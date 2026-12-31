import { Injectable } from '@nestjs/common';
import {
  CustomerPricingContext,
  IPricingStrategy,
  PricingResult,
  ProductPricingInput,
} from './pricing-strategy.interface';
import { Tier1RetailPricingStrategy } from './tier1-retail.strategy';
import { Tier2MemberPricingStrategy } from './tier2-member.strategy';
import { Tier3BulkPricingStrategy } from './tier3-bulk.strategy';

@Injectable()
export class PricingContextService {
  private readonly strategies: IPricingStrategy[];

  constructor(
    private readonly tier3BulkStrategy: Tier3BulkPricingStrategy,
    private readonly tier2MemberStrategy: Tier2MemberPricingStrategy,
    private readonly tier1RetailStrategy: Tier1RetailPricingStrategy,
  ) {
    // Thứ tự ưu tiên bắt buộc: Tier 3 (Sỉ) → Tier 2 (Thành viên) → Tier 1 (Bán lẻ)
    this.strategies = [
      this.tier3BulkStrategy,
      this.tier2MemberStrategy,
      this.tier1RetailStrategy,
    ];
  }

  resolvePrice(
    product: ProductPricingInput,
    quantity: number,
    customer: CustomerPricingContext = { customerId: null },
  ): PricingResult {
    for (const strategy of this.strategies) {
      if (strategy.canApply(product, quantity, customer)) {
        return strategy.calculateUnitPrice(product, quantity, customer);
      }
    }

    return this.tier1RetailStrategy.calculateUnitPrice(
      product,
      quantity,
      customer,
    );
  }
}
