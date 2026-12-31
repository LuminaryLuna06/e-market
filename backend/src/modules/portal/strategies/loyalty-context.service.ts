import { Injectable } from '@nestjs/common';
import { EliteLoyaltyStrategy } from './elite-loyalty.strategy';
import {
  ILoyaltyStrategy,
  LoyaltyEvaluationResult,
} from './loyalty-strategy.interface';
import { StandardLoyaltyStrategy } from './standard-loyalty.strategy';
import { VipLoyaltyStrategy } from './vip-loyalty.strategy';

@Injectable()
export class LoyaltyContextService {
  private readonly strategies: ILoyaltyStrategy[];

  constructor(
    private readonly vipStrategy: VipLoyaltyStrategy,
    private readonly eliteStrategy: EliteLoyaltyStrategy,
    private readonly standardStrategy: StandardLoyaltyStrategy,
  ) {
    // Kiểm tra từ hạng cao nhất xuống thấp nhất
    this.strategies = [
      this.vipStrategy,
      this.eliteStrategy,
      this.standardStrategy,
    ];
  }

  evaluateTier(quarterSpend: number): LoyaltyEvaluationResult {
    const safeSpend = Number.isFinite(quarterSpend) ? quarterSpend : 0;
    for (const strategy of this.strategies) {
      if (strategy.matches(safeSpend)) {
        return strategy.evaluate();
      }
    }
    return this.standardStrategy.evaluate();
  }
}
