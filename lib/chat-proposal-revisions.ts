import type { RerunProposal } from './types/chat';

const listBlock = (title: string, items?: string[]) => {
  const cleanItems = items?.map((item) => item.trim()).filter(Boolean) ?? [];
  if (cleanItems.length === 0) return [];
  return [title, ...cleanItems.map((item) => `- ${item}`)];
};

export function buildRerunRevisionRequest(
  proposal: RerunProposal,
  addition: string,
): string {
  const originalRequest = (proposal.original_request ?? proposal.instruction).trim();
  const currentPlan = (proposal.plan_summary ?? proposal.instruction).trim();

  return [
    '기존 재생성 계획을 아래 추가 의견에 맞춰 다시 다듬어줘.',
    '',
    `원래 요청: ${originalRequest}`,
    `현재 방향: ${currentPlan}`,
    ...listBlock('현재 판단 근거:', proposal.rationale),
    ...listBlock('현재 제약:', proposal.constraints),
    `추가 의견: ${addition.trim()}`,
  ].join('\n');
}
