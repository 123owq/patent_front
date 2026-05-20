import { describe, expect, it } from 'vitest';
import type { ClaimConclusionItem } from '@/lib/types/output';
import { summarizeClaimConclusions } from './ClaimConclusionSection.utils';

const baseItem = {
  claim_number: 1,
  rejection_type: '진보성',
  merged_from: [],
  our_reasoning: 'reason',
} satisfies Omit<ClaimConclusionItem, 'our_verdict'>;

describe('summarizeClaimConclusions', () => {
  it('counts strict agreement as 동의 only', () => {
    const summary = summarizeClaimConclusions([
      { ...baseItem, claim_number: 1, our_verdict: '동의' },
      { ...baseItem, claim_number: 2, our_verdict: '부분동의' },
      { ...baseItem, claim_number: 3, our_verdict: '반대' },
    ]);

    expect(summary.strictAgreements).toBe(1);
    expect(summary.looseAgreements).toBe(2);
    expect(summary.total).toBe(3);
  });

  it('returns zero counts for an empty result', () => {
    expect(summarizeClaimConclusions([])).toEqual({
      total: 0,
      strictAgreements: 0,
      looseAgreements: 0,
      partialAgreements: 0,
      disagreements: 0,
    });
  });
});
