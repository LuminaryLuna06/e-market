import { Module } from '@nestjs/common';
import { PricingContextService } from './strategies/pricing-context.service';
import { Tier1RetailPricingStrategy } from './strategies/tier1-retail.strategy';
import { Tier2MemberPricingStrategy } from './strategies/tier2-member.strategy';
import { Tier3BulkPricingStrategy } from './strategies/tier3-bulk.strategy';

@Module({
  providers: [
    Tier1RetailPricingStrategy,
    Tier2MemberPricingStrategy,
    Tier3BulkPricingStrategy,
    PricingContextService,
  ],
  exports: [PricingContextService],
})
export class PosModule {}
