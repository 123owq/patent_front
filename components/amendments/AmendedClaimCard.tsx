import { useMemo } from 'react';
import { DiffRenderer }  from '@/components/shared';
import { SpecBasisChips } from './SpecBasisChips';
import { computeDiff } from '@/lib/utils/diff';
import type { AmendedClaim } from '@/lib/types/output';

function isNoChange(claim: AmendedClaim): boolean {
  if (claim.is_same) return true;
  const t = claim.amended_text;
  return !t || t.trim() === '원문 유지';
}

interface AmendedClaimCardProps {
  claim: AmendedClaim;
}

export function AmendedClaimCard({ claim }: AmendedClaimCardProps) {
  const noChange = isNoChange(claim);

  const diffTokens = useMemo(() => {
    if (noChange) return null;
    if (claim.diff) return claim.diff;
    if (claim.amended_text) return computeDiff(claim.original_text, claim.amended_text);
    return null;
  }, [claim.diff, claim.original_text, claim.amended_text, noChange]);

  return (
    <div className="bg-surface border border-border rounded-[10px] overflow-hidden">
      {/* 헤더 바 */}
      <div className="px-[18px] py-3 border-b border-border-light bg-bg flex items-center gap-3">
        <span className="font-mono text-[13px] font-bold text-accent">
          청구항 {claim.claim_number}
        </span>
        <span className="text-[12px] text-muted">{claim.diff_summary}</span>
        {noChange && (
          <span className="text-[11px] px-2 py-0.5 rounded bg-green-light text-green font-bold">
            보정 없음
          </span>
        )}
      </div>

      {/* 본문 */}
      <div className="px-[22px] py-5">
        <div className="text-[10px] font-bold text-muted uppercase tracking-wide mb-2.5">
          {noChange ? '원문 (보정 없음)' : '보정 후 청구항 (인라인 차이)'}
        </div>
        <div className="font-serif text-[14.5px] leading-[2.1] text-text px-[18px] py-4 bg-bg rounded-lg">
          {diffTokens
            ? <DiffRenderer tokens={diffTokens} />
            : claim.original_text}
        </div>
      </div>

      {/* 명세서 뒷받침 */}
      {!noChange && claim.spec_basis.length > 0 && (
        <div className="px-[22px] pb-5 pt-2.5 border-t border-border-light">
          <SpecBasisChips ids={claim.spec_basis} />
        </div>
      )}
    </div>
  );
}
