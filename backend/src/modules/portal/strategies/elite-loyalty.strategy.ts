import { Injectable } from '@nestjs/common';
import { LoyaltyTierCode } from '../../../common/constants/enums';
import {
  ILoyaltyStrategy,
  LoyaltyEvaluationResult,
} from './loyalty-strategy.interface';
import { ELITE_THRESHOLD } from './standard-loyalty.strategy';

export const VIP_THRESHOLD = 5_000_000;

@Injectable()
export class EliteLoyaltyStrategy implements ILoyaltyStrategy {
  readonly tierCode = LoyaltyTierCode.ELITE;

  matches(quarterSpend: number): boolean {
    return quarterSpend >= ELITE_THRESHOLD && quarterSpend < VIP_THRESHOLD;
  }

  evaluate(): LoyaltyEvaluationResult {
    return {
      tierCode: this.tierCode,
      minQuarterSpend: ELITE_THRESHOLD,
    };
  }
}
