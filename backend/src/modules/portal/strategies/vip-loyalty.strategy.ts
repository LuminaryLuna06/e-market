import { Injectable } from '@nestjs/common';
import { LoyaltyTierCode } from '../../../common/constants/enums';
import { VIP_THRESHOLD } from './elite-loyalty.strategy';
import {
  ILoyaltyStrategy,
  LoyaltyEvaluationResult,
} from './loyalty-strategy.interface';

@Injectable()
export class VipLoyaltyStrategy implements ILoyaltyStrategy {
  readonly tierCode = LoyaltyTierCode.VIP;

  matches(quarterSpend: number): boolean {
    return quarterSpend >= VIP_THRESHOLD;
  }

  evaluate(): LoyaltyEvaluationResult {
    return {
      tierCode: this.tierCode,
      minQuarterSpend: VIP_THRESHOLD,
    };
  }
}
