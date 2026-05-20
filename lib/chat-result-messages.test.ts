import { describe, expect, it } from 'vitest';
import type { AnalysisResult } from './types/analysis';
import { buildPatchAppliedMessage, buildRerunAppliedMessage } from './chat-result-messages';

const analysis = {
  application_number: '10-2014-0036561',
  version: 7,
  amendment: {
    offensive_draft: {
      amended_claims: [{ claim_number: 1 }, { claim_number: 3 }],
    },
    defensive_draft: {
      amended_claims: [{ claim_number: 1 }],
    },
  },
} as AnalysisResult;

describe('chat result messages', () => {
  it('summarizes amendment rerun results', () => {
    expect(buildRerunAppliedMessage('amendment', analysis)).toContain('보정안 재생성 완료');
    expect(buildRerunAppliedMessage('amendment', analysis)).toContain('버전 7');
    expect(buildRerunAppliedMessage('amendment', analysis)).toContain('공격안 2개');
    expect(buildRerunAppliedMessage('amendment', analysis)).toContain('방어안 1개');
  });

  it('summarizes strategy rerun results', () => {
    expect(buildRerunAppliedMessage('strategy', analysis)).toContain('전략과 보정안 재생성 완료');
  });

  it('summarizes applied patches', () => {
    expect(buildPatchAppliedMessage('amendment.defensive_draft.amended_claims[0].amended_text')).toBe(
      '수정 적용 완료: amendment.defensive_draft.amended_claims[0].amended_text 필드를 업데이트했습니다.',
    );
  });
});
