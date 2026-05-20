'use client';

import useSWR from 'swr';
import { api } from '../api';
import type { AnalysisResult } from '../types/analysis';

export function useAnalysis(applicationNumber: string | null, modelId?: string | null) {
  const { data, error, isLoading, mutate } = useSWR<AnalysisResult>(
    applicationNumber ? ['analysis', applicationNumber, modelId ?? null] : null,
    ([, num, selectedModel]) => api.getAnalysis(num as string, selectedModel as string | null),
    { revalidateOnFocus: false },
  );

  return { analysis: data ?? null, error, isLoading, mutate };
}
