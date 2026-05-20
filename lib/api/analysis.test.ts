import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rerunAmendment, rerunStrategy } from './analysis';
import { apiFetch } from './client';

vi.mock('./client', () => ({
  apiFetch: vi.fn(async () => ({})),
}));

describe('analysis rerun api', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockClear();
  });

  it('uses a longer timeout for amendment reruns', async () => {
    await rerunAmendment('10-2014-0036561', { user_instruction: 'revise claims' });

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/analysis/10-2014-0036561/rerun-amendment',
      expect.objectContaining({
        method: 'POST',
        timeoutMs: 300_000,
      }),
    );
  });

  it('uses a longer timeout for strategy reruns', async () => {
    await rerunStrategy('10-2014-0036561', { user_instruction: 'revise strategy' });

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/analysis/10-2014-0036561/rerun-strategy',
      expect.objectContaining({
        method: 'POST',
        timeoutMs: 300_000,
      }),
    );
  });
});
