import { apiFetch } from './client';
import type {
  AnalysisResult,
  StartAnalysisRequest,
  StartAnalysisResponse,
  RerunAmendmentRequest,
  RerunStrategyRequest,
} from '../types/analysis';
import type { CitedArtDetail } from '../types/output';
import { withModelQuery } from '../model-options';

const RERUN_TIMEOUT_MS = 300_000;

export async function startAnalysis(
  req: StartAnalysisRequest,
): Promise<StartAnalysisResponse> {
  return apiFetch<StartAnalysisResponse>('/api/v1/analysis', {
    method: 'POST',
    body: JSON.stringify(req),
  });
}

export async function getAnalysis(
  applicationNumber: string,
  modelId?: string | null,
): Promise<AnalysisResult> {
  return apiFetch<AnalysisResult>(
    withModelQuery(`/api/v1/analysis/${encodeURIComponent(applicationNumber)}`, modelId),
  );
}

export async function getCitedArtDetail(
  applicationNumber: string,
  citedArtId: string,
): Promise<CitedArtDetail> {
  return apiFetch<CitedArtDetail>(
    `/api/v1/analysis/${encodeURIComponent(applicationNumber)}/prior-art/${encodeURIComponent(citedArtId)}`,
  );
}

export async function rerunAmendment(
  applicationNumber: string,
  req: RerunAmendmentRequest,
  modelId?: string | null,
): Promise<AnalysisResult> {
  return apiFetch<AnalysisResult>(
    withModelQuery(
      `/api/v1/analysis/${encodeURIComponent(applicationNumber)}/rerun-amendment`,
      modelId,
    ),
    { method: 'POST', body: JSON.stringify(req), timeoutMs: RERUN_TIMEOUT_MS },
  );
}

export async function rerunStrategy(
  applicationNumber: string,
  req: RerunStrategyRequest,
  modelId?: string | null,
): Promise<AnalysisResult> {
  return apiFetch<AnalysisResult>(
    withModelQuery(
      `/api/v1/analysis/${encodeURIComponent(applicationNumber)}/rerun-strategy`,
      modelId,
    ),
    { method: 'POST', body: JSON.stringify(req), timeoutMs: RERUN_TIMEOUT_MS },
  );
}
