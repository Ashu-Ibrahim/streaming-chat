// app/page.tsx
'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Avatar } from './components/Avatar';
import { TypingDots } from './components/TypingDots';
import { MessageBubble } from './components/MessageBubble';
import { ChatInputForm } from './components/ChatInputForm';
import { ErrorBanner } from './components/ErrorBanner';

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

  const handleSend = () => {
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
              <MessageBubble key={message.id} message={message as never} />
            ))}

            {status === 'submitted' && (
              <div className="flex items-end gap-2">
                <Avatar role="assistant" />
                <div className="bg-gray-800 border border-gray-700 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                  <TypingDots />
                </div>
              </div>
            )}

            {error && <ErrorBanner message={error.message} onRetry={handleRetry} />}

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
      <ChatInputForm
        value={input}
        onChange={setInput}
        onSubmit={handleSend}
        onStop={stop}
        isLoading={isLoading}
      />
    </div>
  );
}
