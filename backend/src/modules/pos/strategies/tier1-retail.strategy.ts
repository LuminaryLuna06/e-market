import { Injectable } from '@nestjs/common';
import { PricingTier } from '../../../common/constants/enums';
import {
  CustomerPricingContext,
  IPricingStrategy,
  PricingResult,
  ProductPricingInput,
} from './pricing-strategy.interface';

@Injectable()
export class Tier1RetailPricingStrategy implements IPricingStrategy {
  readonly tier = PricingTier.TIER_1_RETAIL;

  canApply(
    _product: ProductPricingInput,
    _quantity: number,
    _customer: CustomerPricingContext,
  ): boolean {
    return true;
  }

  calculateUnitPrice(
    product: ProductPricingInput,
    _quantity: number,
    _customer: CustomerPricingContext,
  ): PricingResult {
    return {
      unitPrice: product.listPrice,
      appliedTier: this.tier,
    };
  }
}
