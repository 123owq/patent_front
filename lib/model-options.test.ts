import { describe, expect, it } from 'vitest';
import {
  ANALYSIS_MODEL_OPTIONS,
  DEFAULT_ANALYSIS_MODEL_ID,
  getModelLabel,
  withModelQuery,
} from './model-options';

describe('analysis model options', () => {
  it('includes the supported cached result folders plus google gemini', () => {
    expect(ANALYSIS_MODEL_OPTIONS.map((option) => option.id)).toEqual([
      'openai__gpt-5.4',
      'anthropic__claude-sonnet-4.6',
      'deepseek__deepseek-v4-flash',
      'google__gemini-3.1-pro-preview',
    ]);
    expect(DEFAULT_ANALYSIS_MODEL_ID).toBe('openai__gpt-5.4');
  });

  it('formats labels and appends model query params', () => {
    expect(getModelLabel('google__gemini-3.1-pro-preview')).toBe(
      'google/gemini-3.1-pro-preview',
    );
    expect(withModelQuery('/analysis/10-2014-0036561/summary', 'openai__gpt-5.4')).toBe(
      '/analysis/10-2014-0036561/summary?model_id=openai__gpt-5.4',
    );
  });
});
