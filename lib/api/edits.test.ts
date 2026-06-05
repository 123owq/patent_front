import { beforeEach, describe, expect, it, vi } from 'vitest';
import { previewEdit } from './edits';
import { apiFetch } from './client';

vi.mock('./client', () => ({
  apiFetch: vi.fn(async () => ({})),
}));

describe('edits api', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockClear();
  });

  it('passes model_id to edit preview requests', async () => {
    await previewEdit(
      '10-2014-0036561',
      { target_path: 'claim_parse.total_claims', new_value: '7' },
      'deepseek__deepseek-v4-flash',
    );

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/analysis/10-2014-0036561/edits/preview?model_id=deepseek__deepseek-v4-flash',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ target_path: 'claim_parse.total_claims', new_value: '7' }),
      }),
    );
  });
});
