import { describe, expect, it } from 'vitest';
import { buildRerunRevisionRequest } from './chat-proposal-revisions';
import type { RerunProposal } from './types/chat';

describe('buildRerunRevisionRequest', () => {
  it('keeps the original request clean when revising an already revised proposal', () => {
    const proposal: RerunProposal = {
      tool_name: 'strategy',
      instruction: '진보성 반박 중심으로 전략과 보정안을 보강',
      original_request: '보정청구항을 더 강하게 보강해줘',
      plan_summary: '방어 전략 중심으로 전략을 재정리합니다.',
      rationale: ['전략 변경은 보정안과 정합성을 맞춰야 합니다.'],
      constraints: ['권리범위를 불필요하게 좁히지 않습니다.'],
    };

    const request = buildRerunRevisionRequest(proposal, '더 할만한거 없니');

    expect(request).toContain('원래 요청: 보정청구항을 더 강하게 보강해줘');
    expect(request).toContain('추가 의견: 더 할만한거 없니');
    expect(request).not.toContain('기존 요청: 기존 재생성 계획');
  });
});
