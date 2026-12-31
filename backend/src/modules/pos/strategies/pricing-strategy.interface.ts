import { PricingTier } from '../../../common/constants/enums';

export interface ProductPricingInput {
  listPrice: number;
  memberPrice: number | null;
  bulkPrice: number | null;
  minBulkQuantity: number;
}

export interface CustomerPricingContext {
  customerId: string | null;
}

export interface PricingResult {
  unitPrice: number;
  appliedTier: PricingTier;
}

export interface IPricingStrategy {
  readonly tier: PricingTier;
  canApply(
    product: ProductPricingInput,
    quantity: number,
    customer: CustomerPricingContext,
  ): boolean;
  calculateUnitPrice(
    product: ProductPricingInput,
    quantity: number,
    customer: CustomerPricingContext,
  ): PricingResult;
}
