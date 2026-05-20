import type { AnalysisResult } from './types/analysis';
import type { RerunProposal } from './types/chat';

export function buildPatchAppliedMessage(targetPath: string): string {
  return `수정 적용 완료: ${targetPath} 필드를 업데이트했습니다.`;
}

export function buildRerunAppliedMessage(
  toolName: RerunProposal['tool_name'],
  analysis: AnalysisResult,
): string {
  const offensiveCount = analysis.amendment.offensive_draft.amended_claims.length;
  const defensiveCount = analysis.amendment.defensive_draft.amended_claims.length;
  const title = toolName === 'strategy'
    ? '전략과 보정안 재생성 완료'
    : '보정안 재생성 완료';

  return `${title}: 버전 ${analysis.version}으로 저장했습니다. 공격안 ${offensiveCount}개, 방어안 ${defensiveCount}개 보정청구항이 반영되었습니다.`;
}
