import { apiFetch } from './client';
import type {
  AnalysisResult,
  ApplyEditRequest,
  RevertEditRequest,
} from '../types/analysis';
import { withModelQuery } from '../model-options';

export async function applyEdit(
  applicationNumber: string,
  req: ApplyEditRequest,
  modelId?: string | null,
): Promise<AnalysisResult> {
  return apiFetch<AnalysisResult>(
    withModelQuery(
      `/api/v1/analysis/${encodeURIComponent(applicationNumber)}/edits/apply`,
      modelId,
    ),
    { method: 'POST', body: JSON.stringify(req) },
  );
}

export async function revertEdit(
  applicationNumber: string,
  req: RevertEditRequest,
  modelId?: string | null,
): Promise<AnalysisResult> {
  return apiFetch<AnalysisResult>(
    withModelQuery(
      `/api/v1/analysis/${encodeURIComponent(applicationNumber)}/edits/revert`,
      modelId,
    ),
    { method: 'POST', body: JSON.stringify(req) },
  );
}
