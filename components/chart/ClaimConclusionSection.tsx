import { Badge } from '@/components/shared/Badge';
import type { ClaimConclusionResult, Verdict } from '@/lib/types/output';
import { summarizeClaimConclusions } from './ClaimConclusionSection.utils';

const VERDICT_VARIANTS: Record<Verdict, 'green' | 'amber' | 'red'> = {
  동의: 'green',
  부분동의: 'amber',
  반대: 'red',
};

function SummaryTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface px-4 py-3">
      <div className="text-[10px] font-bold uppercase text-muted">{label}</div>
      <div className="mt-1 text-[18px] font-bold text-text">{value}</div>
      <div className="mt-0.5 text-[11px] text-muted">{sub}</div>
    </div>
  );
}

export function ClaimConclusionSection({
  conclusion,
}: {
  conclusion?: ClaimConclusionResult | null;
}) {
  const items = conclusion?.items ?? [];
  if (items.length === 0) return null;

  const summary = summarizeClaimConclusions(items);

  return (
    <section className="mt-9 border-t border-border pt-7">
      <div className="mb-4">
        <h3 className="font-serif text-[18px] font-bold text-text">
          청구항별 최종 판단
        </h3>
        <p className="mt-1 text-[12px] text-muted">
          심사관 판단 대비 AI 판단의 strict/loose 일치 요약입니다.
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <SummaryTile
          label="Strict"
          value={`${summary.strictAgreements}/${summary.total}`}
          sub="동의만 일치"
        />
        <SummaryTile
          label="Loose"
          value={`${summary.looseAgreements}/${summary.total}`}
          sub="동의 + 부분동의"
        />
        <SummaryTile
          label="부분동의"
          value={`${summary.partialAgreements}`}
          sub="일부 근거 인정"
        />
        <SummaryTile
          label="반대"
          value={`${summary.disagreements}`}
          sub="AI가 다르게 판단"
        />
      </div>

      <div className="flex flex-col gap-2.5">
        {items.map((item) => (
          <article
            key={`${item.claim_number}-${item.rejection_type}`}
            className="rounded-lg border border-border bg-surface px-4 py-3"
          >
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-bold text-text">
                청구항 {item.claim_number}
              </span>
              <Badge label={item.rejection_type} variant="muted" />
              <Badge
                label={item.our_verdict}
                variant={VERDICT_VARIANTS[item.our_verdict]}
              />
              {item.merged_from.length > 0 && (
                <span className="text-[11px] text-muted">
                  병합: {item.merged_from.join(', ')}
                </span>
              )}
            </div>
            <p className="text-[13px] leading-relaxed text-text-secondary">
              {item.our_reasoning}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
