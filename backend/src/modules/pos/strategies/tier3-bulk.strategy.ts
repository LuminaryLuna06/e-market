import { Injectable } from '@nestjs/common';
import { PricingTier } from '../../../common/constants/enums';
import {
  CustomerPricingContext,
  IPricingStrategy,
  PricingResult,
  ProductPricingInput,
} from './pricing-strategy.interface';

@Injectable()
export class Tier3BulkPricingStrategy implements IPricingStrategy {
  readonly tier = PricingTier.TIER_3_BULK;

  canApply(
    product: ProductPricingInput,
    quantity: number,
    _customer: CustomerPricingContext,
  ): boolean {
    return (
      product.bulkPrice !== null &&
      product.minBulkQuantity > 0 &&
      quantity >= product.minBulkQuantity
    );
  }

  calculateUnitPrice(
    product: ProductPricingInput,
    _quantity: number,
    _customer: CustomerPricingContext,
  ): PricingResult {
    return {
      unitPrice: product.bulkPrice ?? product.listPrice,
      appliedTier: this.tier,
    };
  }
}
