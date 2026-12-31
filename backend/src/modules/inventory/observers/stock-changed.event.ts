export const STOCK_CHANGED_EVENT = 'stock.changed';

export class StockChangedEvent {
  constructor(
    public readonly warehouseId: string,
    public readonly productId: string,
    public readonly triggeredBy: string,
  ) {}
}
