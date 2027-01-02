import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { randomUUID } from 'node:crypto';
import { RecordStatus } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export type CatalogImportType = 'products' | 'categories' | 'suppliers';

export interface ImportRowError {
  rowNumber: number;
  code: string;
  message: string;
}

export interface ImportResult {
  successCount: number;
  failCount: number;
  errorReportUrl: string | null;
  errors: ImportRowError[];
}

@Injectable()
export class CatalogImportService {
  private readonly errorReports = new Map<
    string,
    { filename: string; buffer: Buffer; createdAt: number }
  >();

  constructor(private readonly prisma: PrismaService) {}

  private assertImportType(raw: string): CatalogImportType {
    if (raw === 'products' || raw === 'categories' || raw === 'suppliers') {
      return raw;
    }
    throw new BadRequestException({
      code: 'MS02',
      message: 'Loại danh mục import không hợp lệ (products | categories | suppliers).',
    });
  }

  private cellToString(value: ExcelJS.CellValue): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
      if ('text' in value && typeof value.text === 'string') {
        return value.text.trim();
      }
      if ('result' in value && value.result !== undefined) {
        return String(value.result).trim();
      }
    }
    return String(value).trim();
  }

  private cellToNumber(value: ExcelJS.CellValue): number | null {
    const raw = this.cellToString(value);
    if (!raw) return null;
    const parsed = Number(raw.replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
  }

  private cellToBoolean(value: ExcelJS.CellValue): boolean {
    const raw = this.cellToString(value).toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'co' || raw === 'có' || raw === 'yes';
  }

  async generateTemplate(
    rawType: string,
  ): Promise<{ filename: string; buffer: Buffer }> {
    const type = this.assertImportType(rawType);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sheet1');

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };

    let titleText = '';
    let headers: string[] = [];

    if (type === 'categories') {
      titleText = 'Danh mục ngành hàng';
      headers = ['Mã ngành hàng', 'Tên ngành hàng', 'Mô tả'];
    } else if (type === 'suppliers') {
      titleText = 'Danh mục nhà cung cấp';
      headers = ['Mã NCC', 'Tên nhà cung cấp', 'Số điện thoại', 'Email', 'Địa chỉ'];
    } else {
      titleText = 'Danh mục sản phẩm';
      headers = [
        'SKU',
        'Mã',
        'Tên sản phẩm',
        'ĐVT',
        'Giá bán lẻ',
        'Giá thành viên',
        'Giá sỉ',
        'SL sỉ tối thiểu',
        'VAT',
        'Hàng cân',
        'Barcode',
        'Xuất xứ',
        'Vị trí kệ',
      ];

      const activeCategories = await this.prisma.category.findMany({
        where: { status: RecordStatus.ACTIVE },
        orderBy: { categoryId: 'asc' },
        select: { categoryCode: true, categoryName: true },
        take: 100,
      });

      const refSheet = workbook.addWorksheet('Ma_Nganh_Hang');
      refSheet.addRow(['Mã ngành hàng', 'Tên ngành hàng']);
      refSheet.getRow(1).font = { bold: true };
      for (const cat of activeCategories) {
        refSheet.addRow([cat.categoryCode, cat.categoryName]);
      }
      refSheet.columns.forEach((col) => {
        col.width = 28;
      });
    }

    const colCount = headers.length;
    sheet.mergeCells(1, 1, 1, colCount);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = titleText;
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    titleCell.font = { size: 12, bold: false };
    for (let c = 1; c <= colCount; c++) {
      sheet.getCell(1, c).border = thinBorder;
    }

    const headerRow = sheet.getRow(2);
    headers.forEach((h, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = h;
      cell.alignment = { horizontal: 'left', vertical: 'middle' };
      cell.border = thinBorder;
    });

    for (let r = 3; r <= 7; r++) {
      const row = sheet.getRow(r);
      for (let c = 1; c <= colCount; c++) {
        row.getCell(c).border = thinBorder;
      }
    }

    sheet.columns.forEach((col, idx) => {
      col.width = idx === 2 && type === 'products' ? 24 : 15;
    });

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return {
      filename: `template-${type}.xlsx`,
      buffer: Buffer.from(arrayBuffer),
    };
  }

  async importExcel(
    rawType: string,
    fileBuffer: Buffer,
    user: AuthenticatedUser,
  ): Promise<ImportResult> {
    const type = this.assertImportType(rawType);
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException({
        code: 'MS02',
        message: 'Tệp Excel trống hoặc không hợp lệ.',
      });
    }

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(fileBuffer as unknown as ExcelJS.Buffer);
    } catch {
      throw new BadRequestException({
        code: 'MS02',
        message: 'Không thể đọc tệp Excel (.xlsx). Vui lòng kiểm tra định dạng tệp.',
      });
    }

    const sheet = workbook.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      throw new BadRequestException({
        code: 'MS02',
        message: 'Tệp Excel không có dữ liệu.',
      });
    }

    const row1 = sheet.getRow(1);
    const row2 = sheet.getRow(2);
    const row1Cell1 = this.cellToString(row1.getCell(1).value);
    const row1Cell2 = this.cellToString(row1.getCell(2).value);
    const row2Cell1 = this.cellToString(row2.getCell(1).value).toLowerCase();

    const headerKeywords = new Set([
      'sku',
      'sku (*)',
      'mã ngành hàng',
      'mã ngành hàng (*)',
      'mã ncc',
      'mã ncc (*)',
    ]);
    const hasTitleRow =
      row1.getCell(1).isMerged ||
      row1Cell2.length === 0 ||
      (row1Cell1.length > 0 && row1Cell1 === row1Cell2) ||
      headerKeywords.has(row2Cell1);
    const startDataRow = hasTitleRow ? 3 : 2;

    if (sheet.rowCount < startDataRow) {
      throw new BadRequestException({
        code: 'MS02',
        message: `Tệp Excel chưa có dòng dữ liệu (bắt đầu nhập từ dòng ${startDataRow}).`,
      });
    }

    let successCount = 0;
    const errors: ImportRowError[] = [];

    for (let rowIdx = startDataRow; rowIdx <= sheet.rowCount; rowIdx++) {
      const row = sheet.getRow(rowIdx);
      const values = row.values as ExcelJS.CellValue[];
      const hasAnyValue = values
        .slice(1)
        .some((cell) => this.cellToString(cell).length > 0);
      if (!hasAnyValue) continue;

      try {
        if (type === 'categories') {
          await this.importCategoryRow(row, user);
        } else if (type === 'suppliers') {
          await this.importSupplierRow(row, user);
        } else {
          await this.importProductRow(row, user);
        }
        successCount += 1;
      } catch (err) {
        const code = this.cellToString(row.getCell(1).value) || `Dòng ${rowIdx}`;
        const message =
          err instanceof Error ? err.message : 'Dữ liệu dòng không hợp lệ.';
        errors.push({ rowNumber: rowIdx, code, message });
      }
    }

    let errorReportUrl: string | null = null;
    if (errors.length > 0) {
      const reportId = await this.storeErrorReport(type, errors);
      errorReportUrl = `/api/v1/catalog/import-errors/${reportId}`;
    }

    return {
      successCount,
      failCount: errors.length,
      errorReportUrl,
      errors,
    };
  }

  private async importCategoryRow(
    row: ExcelJS.Row,
    user: AuthenticatedUser,
  ): Promise<void> {
    const code = this.cellToString(row.getCell(1).value).toUpperCase();
    const name = this.cellToString(row.getCell(2).value);
    const description = this.cellToString(row.getCell(3).value) || null;

    if (!code || !name) {
      throw new Error('Thiếu mã ngành hàng hoặc tên ngành hàng.');
    }

    const exists = await this.prisma.category.findUnique({
      where: { categoryCode: code },
    });
    if (exists) {
      throw new Error(`Mã ngành hàng "${code}" đã tồn tại.`);
    }

    const created = await this.prisma.category.create({
      data: {
        categoryCode: code,
        categoryName: name,
        description,
        status: RecordStatus.ACTIVE,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: BigInt(user.userId),
        action: 'CREATE',
        targetEntity: 'Category',
        targetId: created.categoryId.toString(),
        newValues: JSON.stringify(created, (_k, v) =>
          typeof v === 'bigint' ? v.toString() : v,
        ),
        reason: 'Import Excel',
      },
    });
  }

  private async importSupplierRow(
    row: ExcelJS.Row,
    user: AuthenticatedUser,
  ): Promise<void> {
    const code = this.cellToString(row.getCell(1).value).toUpperCase();
    const name = this.cellToString(row.getCell(2).value);
    const phone = this.cellToString(row.getCell(3).value) || null;
    const email = this.cellToString(row.getCell(4).value) || null;
    const address = this.cellToString(row.getCell(5).value) || null;

    if (!code || !name) {
      throw new Error('Thiếu mã NCC hoặc tên nhà cung cấp.');
    }

    const exists = await this.prisma.supplier.findUnique({
      where: { supplierCode: code },
    });
    if (exists) {
      throw new Error(`Mã NCC "${code}" đã tồn tại.`);
    }

    const created = await this.prisma.supplier.create({
      data: {
        supplierCode: code,
        name,
        phone,
        email,
        address,
        status: RecordStatus.ACTIVE,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: BigInt(user.userId),
        action: 'CREATE',
        targetEntity: 'Supplier',
        targetId: created.supplierId.toString(),
        newValues: JSON.stringify(created, (_k, v) =>
          typeof v === 'bigint' ? v.toString() : v,
        ),
        reason: 'Import Excel',
      },
    });
  }

  private async importProductRow(
    row: ExcelJS.Row,
    user: AuthenticatedUser,
  ): Promise<void> {
    const code = this.cellToString(row.getCell(1).value).toUpperCase();
    const categoryCode = this.cellToString(row.getCell(2).value).toUpperCase();
    const name = this.cellToString(row.getCell(3).value);
    const unit = this.cellToString(row.getCell(4).value);
    const listPrice = this.cellToNumber(row.getCell(5).value);
    const memberPrice = this.cellToNumber(row.getCell(6).value);
    const bulkPrice = this.cellToNumber(row.getCell(7).value);
    const minBulkQuantity = this.cellToNumber(row.getCell(8).value) ?? 0;
    const vatRate = this.cellToNumber(row.getCell(9).value) ?? 0;
    const isWeighted = this.cellToBoolean(row.getCell(10).value);
    const barcode = this.cellToString(row.getCell(11).value) || null;
    const origin = this.cellToString(row.getCell(12).value) || null;
    const shelfLocation = this.cellToString(row.getCell(13).value) || null;

    if (!code || !categoryCode || !name || !unit || listPrice === null || listPrice < 0) {
      throw new Error(
        'Thiếu thông tin bắt buộc (SKU, Mã ngành hàng, Tên SP, ĐVT, Giá bán lẻ >= 0).',
      );
    }

    const [category, existingCode, existingBarcode] = await Promise.all([
      this.prisma.category.findUnique({ where: { categoryCode } }),
      this.prisma.product.findUnique({ where: { productCode: code } }),
      barcode
        ? this.prisma.product.findFirst({ where: { barcode } })
        : Promise.resolve(null),
    ]);

    if (!category) {
      throw new Error(`Không tìm thấy ngành hàng có mã "${categoryCode}".`);
    }
    if (existingCode) {
      throw new Error(`SKU "${code}" đã tồn tại.`);
    }
    if (existingBarcode) {
      throw new Error(`Barcode "${barcode}" đã được sử dụng.`);
    }

    const created = await this.prisma.product.create({
      data: {
        productCode: code,
        categoryId: category.categoryId,
        productName: name,
        unit,
        listPrice,
        memberPrice,
        bulkPrice,
        minBulkQuantity,
        vatRate,
        isWeighted,
        barcode,
        origin,
        shelfLocation,
        status: RecordStatus.ACTIVE,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: BigInt(user.userId),
        action: 'CREATE',
        targetEntity: 'Product',
        targetId: created.productId.toString(),
        newValues: JSON.stringify(created, (_k, v) =>
          typeof v === 'bigint' ? v.toString() : v,
        ),
        reason: 'Import Excel',
      },
    });
  }

  private async storeErrorReport(
    type: CatalogImportType,
    errors: ImportRowError[],
  ): Promise<string> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Import Errors');
    sheet.addRow(['Dòng Excel', 'Mã đối tượng', 'Chi tiết lỗi']);
    sheet.getRow(1).font = { bold: true };
    for (const err of errors) {
      sheet.addRow([err.rowNumber, err.code, err.message]);
    }
    sheet.columns.forEach((col) => {
      col.width = 28;
    });

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    const reportId = randomUUID();

    if (this.errorReports.size >= 50) {
      const oldestKey = this.errorReports.keys().next().value;
      if (oldestKey) {
        this.errorReports.delete(oldestKey);
      }
    }

    this.errorReports.set(reportId, {
      filename: `import-errors-${type}.xlsx`,
      buffer,
      createdAt: Date.now(),
    });

    return reportId;
  }

  getErrorReport(reportId: string): { filename: string; buffer: Buffer } {
    const entry = this.errorReports.get(reportId);
    if (!entry) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }
    return { filename: entry.filename, buffer: entry.buffer };
  }
}
