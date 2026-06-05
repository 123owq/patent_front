import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { chat, streamChat } from './chat';
import { apiFetch } from './client';
import type { ChatRequest } from '../types/chat';

vi.mock('./client', () => ({
  apiFetch: vi.fn(async () => ({})),
}));

vi.mock('@microsoft/fetch-event-source', () => ({
  fetchEventSource: vi.fn(async () => undefined),
}));

const request: ChatRequest = {
  active_strategy: '방어',
  messages: [{ role: 'user', content: '전략을 방어 중심으로 다시 짜줘' }],
};

describe('chat api', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockClear();
    vi.mocked(fetchEventSource).mockClear();
  });

  it('passes model_id to non-streaming chat requests', async () => {
    await chat('10-2024-0003359', request, 'deepseek__deepseek-v4-flash');

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/v1/analysis/10-2024-0003359/chat?model_id=deepseek__deepseek-v4-flash',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('passes model_id to streaming chat requests', () => {
    streamChat(
      '10-2024-0003359',
      request,
      { onToken: vi.fn() },
      'deepseek__deepseek-v4-flash',
    );

    expect(fetchEventSource).toHaveBeenCalledWith(
      expect.stringContaining(
        '/api/v1/analysis/10-2024-0003359/chat/stream?model_id=deepseek__deepseek-v4-flash',
      ),
      expect.any(Object),
    );
  });

  it('notifies done once when done event is followed by connection close', async () => {
    const onDone = vi.fn();
    vi.mocked(fetchEventSource).mockImplementationOnce(async (_url, options) => {
      options?.onmessage?.({ data: '{"type":"done"}' } as MessageEvent);
      options?.onclose?.();
    });

    streamChat('10-2024-0003359', request, { onToken: vi.fn(), onDone });
    await Promise.resolve();

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('preserves rerun proposal draft fields from SSE proposals', async () => {
    const onRerunProposal = vi.fn();
    vi.mocked(fetchEventSource).mockImplementationOnce(async (_url, options) => {
      options?.onmessage?.({
        data: JSON.stringify({
          type: 'proposals',
          data: [{
            tool: 'propose_regenerate',
            input: {
              tool_name: 'amendment',
              hint: '구체화 지시',
              original_request: '보정청구항을 더 강하게 보강해줘',
              plan_summary: '보정안만 더 구체화합니다.',
              rationale: ['명세서 근거를 유지합니다.'],
              constraints: ['신규사항 추가 위험을 피함'],
            },
          }],
        }),
      } as MessageEvent);
    });

    streamChat('10-2024-0003359', request, { onToken: vi.fn(), onRerunProposal });
    await Promise.resolve();

    expect(onRerunProposal).toHaveBeenCalledWith([{
      tool_name: 'amendment',
      instruction: '구체화 지시',
      original_request: '보정청구항을 더 강하게 보강해줘',
      plan_summary: '보정안만 더 구체화합니다.',
      rationale: ['명세서 근거를 유지합니다.'],
      constraints: ['신규사항 추가 위험을 피함'],
    }]);
  });
});
