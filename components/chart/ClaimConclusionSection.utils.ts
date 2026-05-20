import type { ClaimConclusionItem } from '@/lib/types/output';

export interface ClaimConclusionSummary {
  total: number;
  strictAgreements: number;
  looseAgreements: number;
  partialAgreements: number;
  disagreements: number;
}

export function summarizeClaimConclusions(
  items: ClaimConclusionItem[],
): ClaimConclusionSummary {
  const strictAgreements = items.filter((item) => item.our_verdict === '동의').length;
  const partialAgreements = items.filter((item) => item.our_verdict === '부분동의').length;
  const disagreements = items.filter((item) => item.our_verdict === '반대').length;

  return {
    total: items.length,
    strictAgreements,
    looseAgreements: strictAgreements + partialAgreements,
    partialAgreements,
    disagreements,
  };
}
