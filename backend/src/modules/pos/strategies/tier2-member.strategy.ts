import { Injectable } from '@nestjs/common';
import { PricingTier } from '../../../common/constants/enums';
import {
  CustomerPricingContext,
  IPricingStrategy,
  PricingResult,
  ProductPricingInput,
} from './pricing-strategy.interface';

@Injectable()
export class Tier2MemberPricingStrategy implements IPricingStrategy {
  readonly tier = PricingTier.TIER_2_MEMBER;

  canApply(
    product: ProductPricingInput,
    _quantity: number,
    customer: CustomerPricingContext,
  ): boolean {
    return customer.customerId !== null && product.memberPrice !== null;
  }

  calculateUnitPrice(
    product: ProductPricingInput,
    _quantity: number,
    _customer: CustomerPricingContext,
  ): PricingResult {
    return {
      unitPrice: product.memberPrice ?? product.listPrice,
      appliedTier: this.tier,
    };
  }
}
