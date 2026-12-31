import { LoyaltyTierCode } from '../../../common/constants/enums';

export interface LoyaltyEvaluationResult {
  tierCode: LoyaltyTierCode;
  minQuarterSpend: number;
}

export interface ILoyaltyStrategy {
  readonly tierCode: LoyaltyTierCode;
  matches(quarterSpend: number): boolean;
  evaluate(): LoyaltyEvaluationResult;
}
