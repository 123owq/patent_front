import type { AnalysisResult } from './types/analysis';
import type { RerunProposal } from './types/chat';

export interface RerunCompletionSummary {
  title: string;
  version: number;
  offensiveCount: number;
  defensiveCount: number;
  changedItems: string[];
}

export function buildPatchAppliedMessage(targetPath: string): string {
  return `수정 적용 완료: ${targetPath} 필드를 업데이트했습니다.`;
}

export function getRerunProgressSteps(toolName: RerunProposal['tool_name']): string[] {
  if (toolName === 'strategy') {
    return ['전략 재생성 중', '보정안 재생성 중', '결과 저장 중'];
  }
  return ['보정안 재생성 중', '결과 저장 중'];
}

export function getRerunCompletionSummary(
  toolName: RerunProposal['tool_name'],
  analysis: AnalysisResult,
): RerunCompletionSummary {
  const offensiveCount = analysis.amendment.offensive_draft.amended_claims.length;
  const defensiveCount = analysis.amendment.defensive_draft.amended_claims.length;
  const title = toolName === 'strategy'
    ? '전략과 보정안 재생성 완료'
    : '보정안 재생성 완료';

  return {
    title,
    version: analysis.version,
    offensiveCount,
    defensiveCount,
    changedItems: [
      ...(toolName === 'strategy' ? ['방어/공격 전략 결과 갱신'] : []),
      `공격안 ${offensiveCount}개 보정청구항 반영`,
      `방어안 ${defensiveCount}개 보정청구항 반영`,
    ],
  };
}

export function buildRerunAppliedMessage(
  toolName: RerunProposal['tool_name'],
  analysis: AnalysisResult,
): string {
  const summary = getRerunCompletionSummary(toolName, analysis);

  return `${summary.title}: 버전 ${summary.version}으로 저장했습니다. 공격안 ${summary.offensiveCount}개, 방어안 ${summary.defensiveCount}개 보정청구항이 반영되었습니다.`;
}
