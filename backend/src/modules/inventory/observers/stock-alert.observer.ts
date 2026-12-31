import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AlertStatus, AlertType } from '../../../common/constants/enums';
import { PrismaService } from '../../../prisma/prisma.service';
import { AlertsGateway } from '../gateways/alerts.gateway';
import { STOCK_CHANGED_EVENT, StockChangedEvent } from './stock-changed.event';

const DEFAULT_NEAR_EXPIRY_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class StockAlertObserver {
  private readonly logger = new Logger(StockAlertObserver.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly alertsGateway: AlertsGateway,
  ) {}

  @OnEvent(STOCK_CHANGED_EVENT, { async: true })
  async handleStockChanged(event: StockChangedEvent): Promise<void> {
    let warehouseId: bigint;
    let productId: bigint;

    try {
      warehouseId = BigInt(event.warehouseId);
      productId = BigInt(event.productId);
    } catch {
      this.logger.warn(
        `Invalid IDs in ${STOCK_CHANGED_EVENT}: warehouseId=${event.warehouseId}, productId=${event.productId}`,
      );
      return;
    }

    try {
      const [balance, policy] = await Promise.all([
        this.prisma.inventoryBalance.findFirst({
          where: { warehouseId, productId },
          select: {
            quantityAvailable: true,
          },
        }),
        this.prisma.inventoryPolicy.findFirst({
          where: { warehouseId, productId },
          select: {
            minQty: true,
            maxQty: true,
            nearExpiryDays: true,
          },
        }),
      ]);

      const available = balance ? Number(balance.quantityAvailable) : 0;
      const minQty = policy ? Number(policy.minQty) : 0;
      const maxQty = policy ? Number(policy.maxQty) : 0;
      const nearExpiryDays =
        policy && policy.nearExpiryDays > 0
          ? policy.nearExpiryDays
          : DEFAULT_NEAR_EXPIRY_DAYS;

      await this.evaluateQuantityAlerts(
        warehouseId,
        productId,
        available,
        minQty,
        maxQty,
        event,
      );

      await this.evaluateExpiryAlert(
        warehouseId,
        productId,
        nearExpiryDays,
        event,
      );
    } catch (error) {
      this.logger.error(
        `Failed to process ${STOCK_CHANGED_EVENT} for warehouse=${event.warehouseId}, product=${event.productId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async evaluateQuantityAlerts(
    warehouseId: bigint,
    productId: bigint,
    available: number,
    minQty: number,
    maxQty: number,
    event: StockChangedEvent,
  ): Promise<void> {
    let activeType: AlertType | null = null;
    let message = '';
    let thresholdQty: number | null = null;

    if (available <= 0) {
      activeType = AlertType.OUT_OF_STOCK;
      thresholdQty = 0;
      message = 'Sản phẩm đã hết hàng khả dụng trong kho.';
    } else if (minQty > 0 && available < minQty) {
      activeType = AlertType.LOW_STOCK;
      thresholdQty = minQty;
      message = `Tồn khả dụng (${available}) thấp hơn ngưỡng tối thiểu (${minQty}).`;
    } else if (maxQty > 0 && available > maxQty) {
      activeType = AlertType.OVERSTOCK;
      thresholdQty = maxQty;
      message = `Tồn khả dụng (${available}) vượt ngưỡng tối đa (${maxQty}).`;
    }

    const quantityTypes = [
      AlertType.OUT_OF_STOCK,
      AlertType.LOW_STOCK,
      AlertType.OVERSTOCK,
    ];

    for (const type of quantityTypes) {
      if (type === activeType) {
        await this.ensurePendingAlert(
          warehouseId,
          productId,
          type,
          available,
          thresholdQty,
          null,
          message,
          event.triggeredBy,
        );
      } else {
        await this.resolvePendingAlert(
          warehouseId,
          productId,
          type,
          event.triggeredBy,
        );
      }
    }
  }

  private async evaluateExpiryAlert(
    warehouseId: bigint,
    productId: bigint,
    nearExpiryDays: number,
    event: StockChangedEvent,
  ): Promise<void> {
    const thresholdDate = new Date(Date.now() + nearExpiryDays * MS_PER_DAY);

    const nearExpiryBatch = await this.prisma.productBatch.findFirst({
      where: {
        warehouseId,
        productId,
        qtyRemaining: { gt: 0 },
        expiryDate: { lte: thresholdDate },
      },
      select: {
        batchId: true,
        batchNo: true,
        expiryDate: true,
        qtyRemaining: true,
      },
      orderBy: [{ expiryDate: 'asc' }, { batchId: 'asc' }],
    });

    if (nearExpiryBatch) {
      const expiryIso = nearExpiryBatch.expiryDate.toISOString().slice(0, 10);
      await this.ensurePendingAlert(
        warehouseId,
        productId,
        AlertType.NEAR_EXPIRY,
        Number(nearExpiryBatch.qtyRemaining),
        nearExpiryDays,
        nearExpiryBatch.batchId,
        `Lô ${nearExpiryBatch.batchNo} sắp hết hạn vào ngày ${expiryIso}.`,
        event.triggeredBy,
      );
    } else {
      await this.resolvePendingAlert(
        warehouseId,
        productId,
        AlertType.NEAR_EXPIRY,
        event.triggeredBy,
      );
    }
  }

  private async ensurePendingAlert(
    warehouseId: bigint,
    productId: bigint,
    alertType: AlertType,
    currentQty: number,
    thresholdQty: number | null,
    batchId: bigint | null,
    message: string,
    triggeredBy: string,
  ): Promise<void> {
    const existing = await this.prisma.stockAlert.findFirst({
      where: {
        warehouseId,
        productId,
        alertType,
        status: AlertStatus.PENDING,
      },
      select: { id: true },
    });

    if (!existing) {
      await this.prisma.stockAlert.create({
        data: {
          warehouseId,
          productId,
          batchId,
          alertType,
          currentQty,
          thresholdQty,
          message,
          status: AlertStatus.PENDING,
        },
      });
    }

    this.alertsGateway.emitStockAlert({
      warehouseId: warehouseId.toString(),
      productId: productId.toString(),
      alertType,
      status: AlertStatus.PENDING,
      message,
      triggeredBy,
      timestamp: new Date().toISOString(),
    });
  }

  private async resolvePendingAlert(
    warehouseId: bigint,
    productId: bigint,
    alertType: AlertType,
    triggeredBy: string,
  ): Promise<void> {
    const result = await this.prisma.stockAlert.updateMany({
      where: {
        warehouseId,
        productId,
        alertType,
        status: AlertStatus.PENDING,
      },
      data: {
        status: AlertStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    if (result.count > 0) {
      this.alertsGateway.emitStockAlert({
        warehouseId: warehouseId.toString(),
        productId: productId.toString(),
        alertType,
        status: AlertStatus.RESOLVED,
        message: 'Cảnh báo đã được xử lý về ngưỡng an toàn.',
        triggeredBy,
        timestamp: new Date().toISOString(),
      });
    }
  }
}
