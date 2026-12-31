import { Injectable } from '@nestjs/common';
import { LoyaltyTierCode } from '../../../common/constants/enums';
import {
  ILoyaltyStrategy,
  LoyaltyEvaluationResult,
} from './loyalty-strategy.interface';

export const ELITE_THRESHOLD = 2_000_000;

@Injectable()
export class StandardLoyaltyStrategy implements ILoyaltyStrategy {
  readonly tierCode = LoyaltyTierCode.STANDARD;

  matches(quarterSpend: number): boolean {
    return quarterSpend < ELITE_THRESHOLD;
  }

  evaluate(): LoyaltyEvaluationResult {
    return {
      tierCode: this.tierCode,
      minQuarterSpend: 0,
    };
  }
}
