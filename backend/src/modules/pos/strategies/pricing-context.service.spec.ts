import { PricingTier } from '../../../common/constants/enums';
import { PricingContextService } from './pricing-context.service';
import { ProductPricingInput } from './pricing-strategy.interface';
import { Tier1RetailPricingStrategy } from './tier1-retail.strategy';
import { Tier2MemberPricingStrategy } from './tier2-member.strategy';
import { Tier3BulkPricingStrategy } from './tier3-bulk.strategy';

describe('PricingContextService', () => {
  let service: PricingContextService;

  const sampleProduct: ProductPricingInput = {
    listPrice: 34000,
    memberPrice: 31500,
    bulkPrice: 29500,
    minBulkQuantity: 6,
  };

  beforeEach(() => {
    service = new PricingContextService(
      new Tier3BulkPricingStrategy(),
      new Tier2MemberPricingStrategy(),
      new Tier1RetailPricingStrategy(),
    );
  });

  it('applies TIER_1_RETAIL for a guest shopper below the bulk threshold', () => {
    const result = service.resolvePrice(sampleProduct, 2, { customerId: null });

    expect(result).toEqual({
      unitPrice: 34000,
      appliedTier: PricingTier.TIER_1_RETAIL,
    });
  });

  it('applies TIER_2_MEMBER for an identified member below the bulk threshold', () => {
    const result = service.resolvePrice(sampleProduct, 5, { customerId: '101' });

    expect(result).toEqual({
      unitPrice: 31500,
      appliedTier: PricingTier.TIER_2_MEMBER,
    });
  });

  it('prioritizes TIER_3_BULK when quantity meets or exceeds minBulkQuantity', () => {
    const memberResult = service.resolvePrice(sampleProduct, 6, {
      customerId: '101',
    });
    const guestResult = service.resolvePrice(sampleProduct, 10, {
      customerId: null,
    });

    expect(memberResult).toEqual({
      unitPrice: 29500,
      appliedTier: PricingTier.TIER_3_BULK,
    });
    expect(guestResult).toEqual({
      unitPrice: 29500,
      appliedTier: PricingTier.TIER_3_BULK,
    });
  });
});
