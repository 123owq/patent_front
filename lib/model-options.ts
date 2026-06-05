export interface AnalysisModelOption {
  id: string;
  label: string;
}

export const ANALYSIS_MODEL_OPTIONS: AnalysisModelOption[] = [
  { id: 'openai__gpt-5.4', label: 'openai/gpt-5.4' },
  { id: 'anthropic__claude-sonnet-4.6', label: 'anthropic/claude-sonnet-4.6' },
  { id: 'deepseek__deepseek-v4-flash', label: 'deepseek/deepseek-v4-flash' },
  { id: 'deepseek__deepseek-v4-pro', label: 'deepseek/deepseek-v4-pro' },
  { id: 'google__gemini-3.1-pro-preview', label: 'google/gemini-3.1-pro-preview' },
];

export const DEFAULT_ANALYSIS_MODEL_ID = ANALYSIS_MODEL_OPTIONS[0].id;

export function getModelLabel(modelId: string | null | undefined): string {
  if (!modelId) return '';
  return ANALYSIS_MODEL_OPTIONS.find((option) => option.id === modelId)?.label
    ?? modelId.replaceAll('__', '/');
}

export function withModelQuery(path: string, modelId: string | null | undefined): string {
  if (!modelId) return path;
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}model_id=${encodeURIComponent(modelId)}`;
}
