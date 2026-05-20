import { clsx } from 'clsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Message } from '@/lib/types/chat';

interface MessageBubbleProps {
  msg: Message;
  /** 스트리밍 중인 부분 텍스트. msg.role === 'assistant' 인 스트리밍 버블에 사용 */
  streamingText?: string;
}

export function MessageBubble({ msg, streamingText }: MessageBubbleProps) {
  const isUser = msg.role === 'user';
  const displayText = streamingText ?? msg.content;

  return (
    <div className={clsx('flex mb-2.5', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={clsx(
          'max-w-[84%] px-3.5 py-2.5 text-[13px] leading-[1.65]',
          isUser
            ? 'bg-accent text-white rounded-[12px_12px_2px_12px]'
            : 'bg-bg text-text border border-border-light rounded-[12px_12px_12px_2px]',
        )}
      >
        {isUser ? (
          displayText
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => <h1 className="text-[15px] font-bold mt-2 mb-1">{children}</h1>,
              h2: ({ children }) => <h2 className="text-[14px] font-bold mt-2 mb-1">{children}</h2>,
              h3: ({ children }) => <h3 className="text-[13px] font-semibold mt-1.5 mb-0.5">{children}</h3>,
              p: ({ children }) => <p className="mb-1.5 last:mb-0">{children}</p>,
              strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
              em: ({ children }) => <em className="italic">{children}</em>,
              code: ({ children, className }) =>
                className ? (
                  <pre className="my-2 px-3 py-2 rounded-lg bg-[#1a1f2e] text-[#a8d8a8] text-[11.5px] leading-[1.7] overflow-x-auto font-mono whitespace-pre-wrap">
                    <code>{children}</code>
                  </pre>
                ) : (
                  <code className="px-1 py-0.5 rounded bg-border-light font-mono text-[11.5px]">{children}</code>
                ),
              ul: ({ children }) => <ul className="list-disc list-inside mb-1.5 space-y-0.5">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal list-inside mb-1.5 space-y-0.5">{children}</ol>,
              li: ({ children }) => <li className="text-[13px]">{children}</li>,
              hr: () => <hr className="my-2 border-border-light" />,
              table: ({ children }) => (
                <div className="overflow-x-auto my-2">
                  <table className="w-full text-[12px] border-collapse">{children}</table>
                </div>
              ),
              th: ({ children }) => <th className="px-2 py-1 border border-border-light bg-bg font-semibold text-left">{children}</th>,
              td: ({ children }) => <td className="px-2 py-1 border border-border-light">{children}</td>,
              blockquote: ({ children }) => (
                <blockquote className="border-l-2 border-accent pl-3 my-1.5 text-muted italic">{children}</blockquote>
              ),
            }}
          >
            {displayText}
          </ReactMarkdown>
        )}
        {streamingText !== undefined && (
          <span className="inline-block w-[2px] h-[14px] bg-accent ml-0.5 align-middle animate-pulse" />
        )}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="flex gap-1 px-2.5 py-2 mb-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-muted"
          style={{ animation: `bounce 1s ${i * 0.15}s infinite` }}
        />
      ))}
    </div>
  );
}
