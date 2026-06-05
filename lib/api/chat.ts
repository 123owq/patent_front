import { fetchEventSource } from '@microsoft/fetch-event-source';
import { apiFetch } from './client';
import { config } from '../config';
import type { ChatRequest, ChatResponse, StreamChatCallbacks, RerunProposal } from '../types/chat';
import { withModelQuery } from '../model-options';

export async function chat(
  applicationNumber: string,
  req: ChatRequest,
  modelId?: string | null,
): Promise<ChatResponse> {
  return apiFetch<ChatResponse>(
    withModelQuery(`/api/v1/analysis/${encodeURIComponent(applicationNumber)}/chat`, modelId),
    { method: 'POST', body: JSON.stringify(req) },
  );
}

/**
 * 챗봇 응답을 SSE 스트림으로 수신한다.
 * 백엔드 이벤트 형식:
 *   data: {"type": "token",  "content": "..."}
 *   data: {"type": "done"}
 *
 * @returns 구독 해제 함수 (컴포넌트 unmount 시 호출)
 */
export function streamChat(
  applicationNumber: string,
  req: ChatRequest,
  callbacks: StreamChatCallbacks,
  modelId?: string | null,
): () => void {
  const ctrl = new AbortController();
  const path = withModelQuery(
    `/api/v1/analysis/${encodeURIComponent(applicationNumber)}/chat/stream`,
    modelId,
  );
  const url = `${config.apiBaseUrl}${path}`;
  let doneNotified = false;

  const notifyDone = () => {
    if (doneNotified) return;
    doneNotified = true;
    callbacks.onDone?.();
  };

  void fetchEventSource(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal: ctrl.signal,
    openWhenHidden: true,
    onmessage(ev) {
      try {
        const data = JSON.parse(ev.data) as Record<string, unknown>;
        if (data.type === 'token' && typeof data.content === 'string') {
          callbacks.onToken(data.content);
        }
        if (data.type === 'proposals' && Array.isArray(data.data)) {
          const all = data.data as Array<Record<string, unknown>>;

          const rerunProposals: RerunProposal[] = all
            .filter((p) => p.tool === 'propose_regenerate')
            .map((p) => {
              const input = p.input as Record<string, unknown>;
              return {
                tool_name: input.tool_name as RerunProposal['tool_name'],
                instruction: String(input.hint ?? ''),
                original_request: typeof input.original_request === 'string' ? input.original_request : undefined,
                plan_summary: typeof input.plan_summary === 'string' ? input.plan_summary : undefined,
                rationale: Array.isArray(input.rationale)
                  ? input.rationale.filter((item): item is string => typeof item === 'string')
                  : undefined,
                constraints: Array.isArray(input.constraints)
                  ? input.constraints.filter((item): item is string => typeof item === 'string')
                  : undefined,
              };
            });
          if (rerunProposals.length > 0) callbacks.onRerunProposal?.(rerunProposals);

          const patchProposals: import('../types/chat').PatchProposal[] = all
            .filter((p) => p.tool === 'propose_patch')
            .map((p) => {
              const input = p.input as Record<string, string>;
              return {
                target_path: input.target_path,
                instruction: input.instruction,
                proposed_value: input.proposed_value,
              };
            });
          if (patchProposals.length > 0) callbacks.onPatchProposal?.(patchProposals);
        }
        if (data.type === 'done') {
          notifyDone();
          ctrl.abort('done');
        }
      } catch { /* JSON 파싱 실패 무시 */ }
    },
    onerror(err) {
      callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
      throw err;
    },
    onclose() {
      notifyDone();
    },
  }).catch((err: unknown) => {
    if (ctrl.signal.aborted) return;
    callbacks.onError?.(err instanceof Error ? err : new Error(String(err)));
  });

  return () => { if (!ctrl.signal.aborted) ctrl.abort('unsubscribe'); };
}
