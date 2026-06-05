'use client';

import { useEffect, useRef, useState, KeyboardEvent } from 'react';
import { MessageBubble, TypingIndicator } from './MessageBubble';
import { SuggestionChips } from './SuggestionChips';
import { useChatbot } from '@/lib/hooks/useChatbot';
import { useAnalysisCtx } from '@/lib/providers/AnalysisProvider';
import { useUiStore } from '@/lib/store/ui-store';
import { api } from '@/lib/api';
import {
  buildPatchAppliedMessage,
  buildRerunAppliedMessage,
  getRerunCompletionSummary,
  getRerunProgressSteps,
  type RerunCompletionSummary,
} from '@/lib/chat-result-messages';
import { buildRerunRevisionRequest } from '@/lib/chat-proposal-revisions';
import type { RerunProposal, PatchProposal } from '@/lib/types/chat';
import type { PreviewEditResponse } from '@/lib/types/analysis';
import { useRouter } from 'next/navigation';

interface ChatDrawerProps {
  applicationNumber: string;
  open: boolean;
  onClose: () => void;
}

const INIT_MSG = {
  role: 'assistant' as const,
  content:
    '안녕하세요! 분석이 완료되었습니다.\n거절이유, Claim Chart, 전략, 보정청구항에 대해 질문해 주세요.\n\n전략이나 보정안 재생성을 원하시면 "전략을 방어 중심으로 다시 짜줘" 처럼 말씀해 주세요.',
};

const TOOL_LABEL: Record<RerunProposal['tool_name'], string> = {
  strategy: '⚡ 전략 + 보정안 재생성',
  amendment: '⚡ 보정안 재생성',
};

const TOOL_DESC: Record<RerunProposal['tool_name'], string> = {
  strategy: 'Tool 5(전략) → Tool 6(보정안) 순으로 재실행',
  amendment: 'Tool 6(보정안)만 재실행',
};

type PatchPreviewState = {
  loading: boolean;
  preview?: PreviewEditResponse;
  error?: string;
};

const patchKey = (proposal: PatchProposal) => `${proposal.target_path}\u0000${proposal.proposed_value}`;

const formatPreviewValue = (value: unknown) => {
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
};

export function ChatDrawer({ applicationNumber, open, onClose }: ChatDrawerProps) {
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [revisionDraft, setRevisionDraft] = useState('');
  const [revisionTarget, setRevisionTarget] = useState<number | null>(null);
  const [rerunning, setRerunning] = useState<RerunProposal['tool_name'] | null>(null);
  const [rerunSummary, setRerunSummary] = useState<RerunCompletionSummary | null>(null);
  const [rerunError, setRerunError] = useState<string | null>(null);
  const [applyingPatch, setApplyingPatch] = useState<number | null>(null);
  const [patchDone, setPatchDone] = useState(false);
  const [patchError, setPatchError] = useState<string | null>(null);
  const [patchPreviews, setPatchPreviews] = useState<Record<string, PatchPreviewState>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const activeStrategy = useUiStore((s) => s.activeStrategy);
  const { mutate, modelId } = useAnalysisCtx();

  const {
    messages,
    rerunProposals,
    patchProposals,
    streaming,
    streamingText,
    error,
    send,
    clearHistory,
    dismissRerunProposals,
    dismissPatchProposals,
    appendAssistantMessage,
  } = useChatbot(applicationNumber, modelId);

  /* 새 메시지 / 스트리밍 텍스트 변경 시 자동 스크롤 */
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, streaming, streamingText, rerunProposals]);

  /* 드로어 열릴 때 입력창 포커스 */
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  useEffect(() => {
    if (patchProposals.length === 0) {
      setPatchPreviews({});
      return;
    }

    let cancelled = false;
    const next: Record<string, PatchPreviewState> = {};
    patchProposals.forEach((proposal) => {
      next[patchKey(proposal)] = { loading: true };
    });
    setPatchPreviews(next);

    patchProposals.forEach((proposal) => {
      const key = patchKey(proposal);
      void api.previewEdit(applicationNumber, {
        target_path: proposal.target_path,
        new_value: proposal.proposed_value,
      }, modelId)
        .then((preview) => {
          if (cancelled) return;
          setPatchPreviews((prev) => ({ ...prev, [key]: { loading: false, preview } }));
        })
        .catch((e) => {
          if (cancelled) return;
          setPatchPreviews((prev) => ({
            ...prev,
            [key]: {
              loading: false,
              error: e instanceof Error ? e.message : '수정 미리보기 검증에 실패했습니다.',
            },
          }));
        });
    });

    return () => {
      cancelled = true;
    };
  }, [applicationNumber, modelId, patchProposals]);

  /* ESC 키로 닫기 */
  useEffect(() => {
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const handleSend = (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || streaming) return;
    setInput('');
    setShowSuggestions(false);
    setRerunSummary(null);
    setRerunError(null);
    setPatchError(null);
    setRevisionTarget(null);
    setRevisionDraft('');
    send(q, activeStrategy);
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /* 패치 적용 */
  const handleApplyPatch = async (proposal: PatchProposal, index: number) => {
    const previewState = patchPreviews[patchKey(proposal)];
    if (!previewState?.preview || previewState.error || previewState.loading) {
      setPatchError('수정 미리보기 검증이 완료된 제안만 적용할 수 있습니다.');
      return;
    }

    setApplyingPatch(index);
    setPatchError(null);
    try {
      const updated = await api.applyEdit(applicationNumber, {
        target_path: proposal.target_path,
        new_value: proposal.proposed_value,
        user_instruction: proposal.instruction,
      }, modelId);
      mutate(updated, false);
      appendAssistantMessage(buildPatchAppliedMessage(proposal.target_path));
      setPatchDone(true);
      dismissPatchProposals();
    } catch (e) {
      console.error('patch failed', e);
      setPatchError(e instanceof Error ? e.message : '수정 적용 중 오류가 발생했습니다.');
    } finally {
      setApplyingPatch(null);
    }
  };

  /* 재실행 실행 */
  const handleRerun = async (proposal: RerunProposal) => {
    setRerunning(proposal.tool_name);
    setRerunSummary(null);
    setRerunError(null);
    try {
      let updated;
      if (proposal.tool_name === 'strategy') {
        updated = await api.rerunStrategy(applicationNumber, { user_instruction: proposal.instruction }, modelId);
      } else {
        updated = await api.rerunAmendment(applicationNumber, { user_instruction: proposal.instruction }, modelId);
      }
      mutate(updated, false);
      appendAssistantMessage(buildRerunAppliedMessage(proposal.tool_name, updated));
      setRerunSummary(getRerunCompletionSummary(proposal.tool_name, updated));
      dismissRerunProposals();
    } catch (e) {
      console.error('rerun failed', e);
      setRerunError(e instanceof Error ? e.message : '재생성 중 오류가 발생했습니다.');
    } finally {
      setRerunning(null);
    }
  };

  const handleReviseProposal = (proposal: RerunProposal) => {
    const addition = revisionDraft.trim();
    if (!addition) return;
    const request = buildRerunRevisionRequest(proposal, addition);
    setRevisionTarget(null);
    setRevisionDraft('');
    dismissRerunProposals();
    send(request, activeStrategy);
  };

  const goToTab = (tab: 'strategy' | 'amendments') => {
    const query = modelId ? `?model_id=${encodeURIComponent(modelId)}` : '';
    router.push(`/analysis/${encodeURIComponent(applicationNumber)}/${tab}${query}`);
  };

  const allMessages = messages.length > 0 ? messages : [INIT_MSG];

  return (
    <>
      {/* ── 백드롭 ── */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-[998] transition-opacity duration-300 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{ background: 'rgba(0,0,0,0.25)' }}
        aria-hidden="true"
      />

      {/* ── 드로어 본체 ── */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="AI 챗봇 드로어"
        data-testid="chat-drawer"
        className="fixed top-0 right-0 h-screen z-[999] flex flex-col bg-surface border-l border-border"
        style={{
          width: 480,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
          boxShadow: open ? '-6px 0 32px rgba(0,0,0,0.14)' : 'none',
        }}
      >
        {/* ── 헤더 ── */}
        <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-border bg-bg shrink-0">
          <div className="w-2 h-2 rounded-full bg-green" />
          <div className="flex-1">
            <div className="text-[13px] font-bold text-text">특허 AI 챗봇</div>
            <div className="text-[11px] text-muted">
              전략: <span className="font-semibold text-accent">{activeStrategy}</span>
              &nbsp;·&nbsp;분석 결과 기반 RAG
            </div>
          </div>
          <button
            onClick={clearHistory}
            title="대화 내역 초기화"
            className="text-[11px] text-muted hover:text-red px-2 py-1 rounded border border-transparent hover:border-border-light transition-colors mr-1"
          >
            초기화
          </button>
          <button
            onClick={onClose}
            className="text-muted hover:text-text text-[16px] border-none bg-transparent cursor-pointer leading-none"
            aria-label="챗봇 닫기"
          >
            ✕
          </button>
        </div>

        {/* ── 메시지 목록 ── */}
        <div ref={listRef} className="flex-1 overflow-y-auto px-4 pt-4 pb-2">
          {allMessages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}

          {/* 스트리밍 버블 */}
          {streaming && (
            <MessageBubble
              msg={{ role: 'assistant', content: '' }}
              streamingText={streamingText || undefined}
            />
          )}
          {streaming && !streamingText && <TypingIndicator />}

          {rerunning && (
            <div className="mt-2 mb-3 rounded-[10px] border border-accent-border bg-accent-light overflow-hidden">
              <div className="px-3.5 py-2 border-b border-accent-border flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full border-2 border-accent border-t-transparent inline-block"
                  style={{ animation: 'spin 0.7s linear infinite' }}
                />
                <span className="text-[11px] font-bold text-accent uppercase tracking-wide">
                  재생성 진행 중
                </span>
              </div>
              <div className="px-3.5 py-3">
                <div className="text-[12px] font-semibold text-text mb-2">
                  {TOOL_LABEL[rerunning]}
                </div>
                <ol className="flex flex-col gap-1.5">
                  {getRerunProgressSteps(rerunning).map((step, index) => (
                    <li key={step} className="flex items-center gap-2 text-[12px] text-text">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          index === 0 ? 'bg-accent text-white' : 'bg-bg text-muted border border-border'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className={index === 0 ? 'font-semibold' : 'text-muted'}>
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="text-[11px] text-muted mt-2">
                  완료되면 결과 화면이 자동으로 갱신됩니다.
                </p>
              </div>
            </div>
          )}

          {/* ── 재실행 제안 카드 ── */}
          {rerunProposals.length > 0 && (
            <div className="mt-2 mb-3 rounded-[10px] border border-accent-border bg-accent-light overflow-hidden">
              <div className="px-3.5 py-2 border-b border-accent-border">
                <span className="text-[11px] font-bold text-accent uppercase tracking-wide">
                  AI 재생성 계획 초안
                </span>
              </div>
              <div className="px-3.5 py-3 flex flex-col gap-3">
                {rerunProposals.map((p, i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <div>
                      <div className="text-[12px] font-semibold text-text">
                        {TOOL_LABEL[p.tool_name]}
                      </div>
                      <div className="text-[11px] text-muted">{TOOL_DESC[p.tool_name]}</div>
                    </div>

                    <div className="rounded-lg bg-surface border border-accent-border px-3 py-2 text-[12px] text-text">
                      {p.original_request && (
                        <div className="mb-1.5">
                          <span className="text-muted">요청: </span>
                          {p.original_request}
                        </div>
                      )}
                      <div className="mb-1.5">
                        <span className="text-muted">방향: </span>
                        {p.plan_summary ?? p.instruction}
                      </div>
                      {p.rationale && p.rationale.length > 0 && (
                        <div className="mb-1.5">
                          <div className="text-muted mb-0.5">판단 근거</div>
                          <ul className="list-disc list-inside space-y-0.5">
                            {p.rationale.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </div>
                      )}
                      {p.constraints && p.constraints.length > 0 && (
                        <div>
                          <div className="text-muted mb-0.5">제약</div>
                          <ul className="list-disc list-inside space-y-0.5">
                            {p.constraints.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>

                    {revisionTarget === i && (
                      <div className="flex flex-col gap-1.5">
                        <textarea
                          value={revisionDraft}
                          onChange={(e) => setRevisionDraft(e.target.value)}
                          placeholder="예: 너무 좁히지는 말고, 수치 한정보다는 구조적 특징 위주로 해줘"
                          className="min-h-[70px] resize-none px-2.5 py-2 text-[12px] border border-accent-border rounded-lg outline-none bg-surface text-text"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setRevisionTarget(null);
                              setRevisionDraft('');
                            }}
                            className="px-2.5 py-1.5 bg-transparent border border-border text-[11px] rounded-lg cursor-pointer"
                          >
                            취소
                          </button>
                          <button
                            onClick={() => handleReviseProposal(p)}
                            disabled={!revisionDraft.trim()}
                            className="px-2.5 py-1.5 bg-accent text-white border-none text-[11px] font-bold rounded-lg cursor-pointer disabled:opacity-60"
                          >
                            수정 의견 보내기
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => handleRerun(p)}
                        disabled={rerunning !== null || revisionTarget !== null}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-[12px] font-bold rounded-lg border-none cursor-pointer disabled:opacity-60 transition-opacity"
                      >
                        {rerunning === p.tool_name ? (
                          <>
                            <span
                              className="w-3 h-3 rounded-full border-2 border-white border-t-transparent inline-block"
                              style={{ animation: 'spin 0.7s linear infinite' }}
                            />
                            실행 중
                          </>
                        ) : (
                          '이 방향으로 실행'
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setRevisionTarget(i);
                          setRevisionDraft('');
                        }}
                        disabled={rerunning !== null}
                        className="px-3 py-1.5 bg-surface border border-accent-border text-accent text-[12px] font-bold rounded-lg cursor-pointer disabled:opacity-60"
                      >
                        방향 수정
                      </button>
                      <button
                        onClick={dismissRerunProposals}
                        disabled={rerunning !== null}
                        className="px-3 py-1.5 bg-transparent border border-border text-muted text-[12px] rounded-lg cursor-pointer disabled:opacity-60"
                      >
                        거부
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── 패치 제안 카드 ── */}
          {patchProposals.length > 0 && (
            <div className="mt-2 mb-3 rounded-[10px] border border-border bg-surface overflow-hidden">
              <div className="px-3.5 py-2 border-b border-border">
                <span className="text-[11px] font-bold text-text uppercase tracking-wide">
                  AI 수정 제안
                </span>
              </div>
              <div className="px-3.5 py-3 flex flex-col gap-2.5">
                {patchProposals.map((p, i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    {(() => {
                      const previewState = patchPreviews[patchKey(p)];
                      return (
                        <>
                    <div className="text-[11px] text-muted font-mono break-all">{p.target_path}</div>
                    <div className="text-[12px] text-text">{p.instruction}</div>
                    {previewState?.loading && (
                      <div className="text-[11px] text-muted bg-bg rounded px-2 py-1">
                        수정 경로와 값 검증 중...
                      </div>
                    )}
                    {previewState?.error && (
                      <div className="text-[11px] text-red bg-red-light border border-red rounded px-2 py-1">
                        검증 실패: {previewState.error}
                      </div>
                    )}
                    {previewState?.preview && (
                      <div className="text-[11px] bg-bg rounded px-2 py-1 flex flex-col gap-1">
                        <div className="text-muted">
                          타입: <span className="font-mono">{previewState.preview.value_type}</span>
                          &nbsp;·&nbsp;저장 후 버전 {previewState.preview.next_version}
                        </div>
                        <div>
                          <span className="text-muted">현재값: </span>
                          <span className="font-mono break-all">
                            {formatPreviewValue(previewState.preview.current_value)}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted">새값: </span>
                          <span className="font-mono text-accent break-all">
                            {formatPreviewValue(previewState.preview.normalized_value)}
                          </span>
                        </div>
                      </div>
                    )}
                    <button
                      onClick={() => handleApplyPatch(p, i)}
                      disabled={applyingPatch !== null || !previewState?.preview || previewState.loading || Boolean(previewState.error)}
                      className="self-end flex items-center gap-1.5 px-3 py-1.5 bg-text text-bg text-[12px] font-bold rounded-lg border-none cursor-pointer disabled:opacity-60 transition-opacity"
                    >
                      {applyingPatch === i ? '적용 중...' : '적용'}
                    </button>
                        </>
                      );
                    })()}
                  </div>
                ))}
                <button
                  onClick={dismissPatchProposals}
                  className="self-end text-[11px] text-muted hover:text-text bg-transparent border-none cursor-pointer mt-0.5"
                >
                  닫기
                </button>
              </div>
            </div>
          )}

          {/* 패치 완료 알림 */}
          {patchDone && (
            <div className="flex items-center gap-2 mt-1 mb-2 px-3 py-2 rounded-lg bg-green-light border border-green text-[12px] text-text">
              <span className="text-green">✓</span>
              <span>수정이 적용되었습니다.</span>
              <button
                onClick={() => setPatchDone(false)}
                className="ml-auto text-muted hover:text-text bg-transparent border-none cursor-pointer text-[13px] leading-none"
              >
                ✕
              </button>
            </div>
          )}

          {/* 재실행 완료 알림 */}
          {rerunSummary && (
            <div className="mt-1 mb-2 rounded-[10px] bg-green-light border border-green overflow-hidden text-[12px] text-text">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-green">
                <span className="text-green font-bold">✓</span>
                <div className="flex-1">
                  <div className="font-bold">{rerunSummary.title}</div>
                  <div className="text-[11px] text-muted">버전 {rerunSummary.version}으로 저장했습니다.</div>
                </div>
                <button
                  onClick={() => setRerunSummary(null)}
                  className="text-muted hover:text-text bg-transparent border-none cursor-pointer text-[13px] leading-none"
                >
                  ✕
                </button>
              </div>
              <div className="px-3 py-2">
                <ul className="list-disc list-inside space-y-0.5 mb-2">
                  {rerunSummary.changedItems.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="flex gap-2 justify-end">
                  {rerunSummary.changedItems.some((item) => item.includes('전략')) && (
                    <button
                      onClick={() => goToTab('strategy')}
                      className="px-2.5 py-1.5 rounded-lg border border-green bg-surface text-[11px] font-bold text-text cursor-pointer hover:bg-bg"
                    >
                      전략 탭 보기
                    </button>
                  )}
                  <button
                    onClick={() => goToTab('amendments')}
                    className="px-2.5 py-1.5 rounded-lg border border-green bg-surface text-[11px] font-bold text-text cursor-pointer hover:bg-bg"
                  >
                    보정안 탭 보기
                  </button>
                </div>
              </div>
            </div>
          )}

          {patchError && (
            <div className="flex items-center gap-2 mt-1 mb-2 px-3 py-2 rounded-lg bg-red-light border border-red text-[12px] text-red">
              <span>수정 적용 실패: {patchError}</span>
              <button
                onClick={() => setPatchError(null)}
                className="ml-auto text-muted hover:text-text bg-transparent border-none cursor-pointer text-[13px] leading-none"
              >
                ×
              </button>
            </div>
          )}

          {/* 에러 표시 */}
          {rerunError && (
            <div className="flex items-center gap-2 mt-1 mb-2 px-3 py-2 rounded-lg bg-red-light border border-red text-[12px] text-red">
              <span>재생성 실패: {rerunError}</span>
              <button
                onClick={() => setRerunError(null)}
                className="ml-auto text-muted hover:text-text bg-transparent border-none cursor-pointer text-[13px] leading-none"
              >
                ×
              </button>
            </div>
          )}

          {error && (
            <div className="text-[12px] text-red px-3 py-2 rounded-lg bg-red-light border border-red mt-1 mb-2">
              오류: {error.message}
            </div>
          )}
        </div>

        {/* ── 빠른 질문 칩 ── */}
        {showSuggestions && messages.length === 0 && (
          <SuggestionChips onSelect={(q) => handleSend(q)} />
        )}

        {/* ── 입력창 ── */}
        <div className="flex gap-2 px-4 py-3 border-t border-border-light shrink-0">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={streaming ? '응답 중...' : '질문을 입력하세요...'}
            disabled={streaming || rerunning !== null || applyingPatch !== null}
            className="flex-1 px-3 py-2.5 text-[13px] border border-border rounded-lg outline-none bg-bg text-text focus:border-accent transition-colors disabled:opacity-60"
            data-testid="chat-input"
          />
          <button
            onClick={() => handleSend()}
            disabled={streaming || !input.trim() || rerunning !== null || applyingPatch !== null}
            className="px-4 py-2 bg-accent text-white border-none rounded-lg cursor-pointer text-[13px] font-bold disabled:opacity-50 transition-opacity"
            data-testid="chat-send"
          >
            전송
          </button>
        </div>
      </aside>
    </>
  );
}
