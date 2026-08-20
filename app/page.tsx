// app/page.tsx
'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ChatPage() {
  const [input, setInput] = useState('');
  const [lastUserMessage, setLastUserMessage] = useState('');

  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    onError: (err) => {
      console.error('Chat error:', err);
    },
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  // ---- Auto-scroll logic ----
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isPinnedToBottom, setIsPinnedToBottom] = useState(true);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsPinnedToBottom(distanceFromBottom < 80);
  }, []);

  useEffect(() => {
    if (isPinnedToBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isPinnedToBottom]);

  const jumpToLatest = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    setIsPinnedToBottom(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    setLastUserMessage(input);
    sendMessage({ text: input });
    setInput('');
    setIsPinnedToBottom(true);
  };

  const handleRetry = () => {
    if (regenerate) {
      regenerate();
    } else if (lastUserMessage) {
      sendMessage({ text: lastUserMessage });
    }
  };

  const sendExample = (example: string) => {
    setLastUserMessage(example);
    sendMessage({ text: example });
  };

  return (
    <div className="flex flex-col h-dvh bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm px-4 py-3.5 shadow-sm shrink-0">
        <div className="flex items-center gap-2 max-w-3xl mx-auto">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
            AI
          </div>
          <div>
            <h1 className="text-base font-semibold text-gray-100">Assistant</h1>
            <p className="text-xs text-gray-500">Try: analyze https://example.com</p>
          </div>
        </div>
      </header>

      {/* Messages area */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto px-4 py-6"
        >
          <div className="max-w-3xl mx-auto space-y-5">
            {messages.length === 0 && (
              <div className="text-center mt-16 px-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold mx-auto mb-4">
                  AI
                </div>
                <h2 className="text-gray-200 text-sm font-medium mb-1.5">
                  Start a conversation
                </h2>
                <p className="text-gray-500 text-xs mb-5">
                  Ask me anything, or try analyzing a website below
                </p>
                <div className="flex flex-col gap-2 max-w-xs mx-auto">
                  {[
                    'https://github.com',
                    'https://vercel.com',
                    'How does streaming work?',
                  ].map((example) => (
                    <button
                      key={example}
                      onClick={() => sendExample(example)}
                      className="text-left text-xs text-gray-300 bg-gray-800/60 hover:bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 transition-colors"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}

            {status === 'submitted' && (
              <div className="flex items-end gap-2">
                <Avatar role="assistant" />
                <div className="bg-gray-800 border border-gray-700 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                  <TypingDots />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-end gap-2 animate-message-in">
                <Avatar role="assistant" />
                <div className="border border-red-800 bg-red-950/30 rounded-2xl rounded-bl-sm px-4 py-3 max-w-[85%] sm:max-w-[75%]">
                  <p className="text-xs font-medium text-red-300 mb-1">
                    Something went wrong
                  </p>
                  <p className="text-xs text-red-400/80 mb-3">
                    {parseErrorMessage(error.message)}
                  </p>
                  <button
                    onClick={handleRetry}
                    className="text-xs font-medium bg-red-900/60 hover:bg-red-900 text-red-200 px-3 py-1.5 rounded-full transition-colors"
                  >
                    ↻ Retry last message
                  </button>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {!isPinnedToBottom && (
          <button
            onClick={jumpToLatest}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-gray-100 text-gray-900 text-sm px-4 py-2 rounded-full shadow-lg hover:bg-white transition-colors flex items-center gap-1.5"
          >
            <span>↓</span> Jump to latest
          </button>
        )}
      </div>

      {/* Input area */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-gray-800 bg-gray-900 px-4 py-3 shrink-0"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-3xl mx-auto flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Type a message or paste a URL..."
            disabled={isLoading}
            rows={1}
            className="flex-1 resize-none rounded-2xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-60 max-h-32"
          />
          {isLoading ? (
            <button
              type="button"
              onClick={() => stop()}
              className="rounded-full bg-red-500 hover:bg-red-600 text-white w-11 h-11 shrink-0 flex items-center justify-center transition-colors"
              aria-label="Stop generating"
            >
              <span className="w-3 h-3 bg-white rounded-sm" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white w-11 h-11 shrink-0 flex items-center justify-center disabled:opacity-40 transition-colors"
              aria-label="Send message"
            >
              ↑
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

// ============================================
// Sub-components
// ============================================

function Avatar({ role }: { role: 'user' | 'assistant' }) {
  if (role === 'user') {
    return (
      <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center text-xs font-semibold text-gray-200 shrink-0">
        Me
      </div>
    );
  }
  return (
    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
      AI
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex gap-1 items-center py-0.5">
      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
    </div>
  );
}

function MessageBubble({ message }: { message: any }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex items-end gap-2 animate-message-in ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar role={isUser ? 'user' : 'assistant'} />
      <div className="flex flex-col gap-2 max-w-[85%] sm:max-w-[75%]">
        {message.parts.map((part: any, i: number) => (
          <MessagePart key={i} part={part} isUser={isUser} />
        ))}
      </div>
    </div>
  );
}

function MessagePart({ part, isUser }: { part: any; isUser: boolean }) {
  // ---- Text part ----
  if (part.type === 'text') {
    if (!part.text) return null;
    return (
      <div
        className={`px-4 py-2.5 shadow-sm text-sm leading-relaxed ${
          isUser
            ? 'bg-indigo-600 text-white rounded-2xl rounded-br-sm whitespace-pre-wrap break-words'
            : 'bg-gray-800 text-gray-100 border border-gray-700 rounded-2xl rounded-bl-sm'
        }`}
      >
        {isUser ? (
          part.text
        ) : (
          <div className="prose prose-sm prose-invert max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{part.text}</ReactMarkdown>
          </div>
        )}
      </div>
    );
  }

  // ---- Tool part (fetchMetaTags) ----
  if (part.type === 'tool-fetchMetaTags') {
    return <ToolCallCard part={part} />;
  }

  return null;
}

// ============================================
// Tool lifecycle UI — the 4 distinct states
// ============================================

function ToolCallCard({ part }: { part: any }) {
  const state = part.state;

  // ---- STATE 1: input-streaming ----
  if (state === 'input-streaming') {
    return (
      <div className="border border-gray-700 bg-gray-800/50 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-3 animate-pulse">
        <div className="w-8 h-8 rounded-lg bg-gray-700 flex items-center justify-center shrink-0">
          <span className="text-gray-400 text-xs">🔍</span>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-300">Preparing tool call...</p>
          <p className="text-xs text-gray-500">Reading input</p>
        </div>
      </div>
    );
  }

  // ---- STATE 2: input-available ----
  if (state === 'input-available') {
    return (
      <div className="border border-indigo-800 bg-indigo-950/40 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-indigo-900 flex items-center justify-center shrink-0">
          <div className="w-3.5 h-3.5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
        </div>
        <div>
          <p className="text-xs font-medium text-indigo-200">
            Fetching meta tags for <span className="font-mono">{part.input?.url}</span>
          </p>
          <p className="text-xs text-indigo-400/70">Running fetchMetaTags tool...</p>
        </div>
      </div>
    );
  }

  // ---- STATE 3: output-available (success) ----
  if (state === 'output-available') {
    return <MetaTagsResultCard result={part.output} />;
  }

  // ---- STATE 4: output-error ----
  if (state === 'output-error') {
    return (
      <div className="border border-red-800 bg-red-950/30 rounded-2xl rounded-bl-sm px-4 py-3 flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-red-900/60 flex items-center justify-center shrink-0">
          <span className="text-red-300 text-sm">✕</span>
        </div>
        <div>
          <p className="text-xs font-medium text-red-300">Tool call failed</p>
          <p className="text-xs text-red-400/80 mt-0.5">{part.errorText}</p>
        </div>
      </div>
    );
  }

  return null;
}

// ---- The actual "real component" result card ----
function MetaTagsResultCard({ result }: { result: any }) {
  if (!result) return null;

  return (
    <div className="border border-gray-700 bg-gray-800 rounded-2xl rounded-bl-sm overflow-hidden shadow-sm animate-message-in">
      {result.ogImage && (
        <div className="w-full h-36 bg-gray-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={result.ogImage}
            alt=""
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          {result.favicon && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={result.favicon} alt="" className="w-4 h-4 rounded-sm" />
          )}
          <span className="text-xs text-gray-500 truncate">{result.url}</span>
        </div>
        <h3 className="text-sm font-semibold text-gray-100 mb-1">
          {result.title || <span className="text-gray-500 italic">No title found</span>}
        </h3>
        <p className="text-xs text-gray-400 leading-relaxed">
          {result.description || <span className="italic">No description found</span>}
        </p>
      </div>
    </div>
  );
}

// ============================================
// Helpers
// ============================================

// Route handler kabhi kabhi raw JSON error bhejta hai (jaise 429 rate limit) —
// ye function usay clean, readable message mein convert karta hai
function parseErrorMessage(raw: string | undefined): string {
  if (!raw) return "The response failed to complete. Your message wasn't lost.";

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error) return parsed.error;
  } catch {
    // JSON nahi tha, raw text hi use karo
  }

  return raw;
}