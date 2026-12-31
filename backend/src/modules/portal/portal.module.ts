import { Module } from '@nestjs/common';
import { EliteLoyaltyStrategy } from './strategies/elite-loyalty.strategy';
import { LoyaltyContextService } from './strategies/loyalty-context.service';
import { StandardLoyaltyStrategy } from './strategies/standard-loyalty.strategy';
import { VipLoyaltyStrategy } from './strategies/vip-loyalty.strategy';

@Module({
  providers: [
    StandardLoyaltyStrategy,
    EliteLoyaltyStrategy,
    VipLoyaltyStrategy,
    LoyaltyContextService,
  ],
  exports: [LoyaltyContextService],
})
export class PortalModule {}
