import { Module } from '@nestjs/common';
import { AlertsGateway } from './gateways/alerts.gateway';
import { StockAlertObserver } from './observers/stock-alert.observer';

@Module({
  providers: [AlertsGateway, StockAlertObserver],
  exports: [AlertsGateway, StockAlertObserver],
})
export class InventoryModule {}
