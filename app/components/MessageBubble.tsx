// app/components/MessageBubble.tsx
//
// Renders one chat message, dispatching each `part` to the right renderer.
// This is the "chat message renderer" referenced in the testing brief —
// it must handle every part type the AI SDK can produce for this app:
// plain text and the fetchMetaTags tool call (all 4 lifecycle states).

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Avatar } from './Avatar';
import { ToolCallCard, type ToolPart } from './ToolCallCard';

export type MessagePartData =
  | { type: 'text'; text: string }
  | ({ type: 'tool-fetchMetaTags' } & ToolPart)
  | { type: string; [key: string]: unknown };

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  parts: MessagePartData[];
};

export function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex items-end gap-2 animate-message-in ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar role={isUser ? 'user' : 'assistant'} />
      <div className="flex flex-col gap-2 max-w-[85%] sm:max-w-[75%]">
        {message.parts.map((part, i) => (
          <MessagePart key={i} part={part} isUser={isUser} />
        ))}
      </div>
    </div>
  );
}

export function MessagePart({ part, isUser }: { part: MessagePartData; isUser: boolean }) {
  // ---- Text part ----
  if (part.type === 'text') {
    const text = (part as { text?: string }).text;
    if (!text) return null;
    return (
      <div
        className={`px-4 py-2.5 shadow-sm text-sm leading-relaxed ${
          isUser
            ? 'bg-indigo-600 text-white rounded-2xl rounded-br-sm whitespace-pre-wrap break-words'
            : 'bg-gray-800 text-gray-100 border border-gray-700 rounded-2xl rounded-bl-sm'
        }`}
      >
        {isUser ? (
          text
        ) : (
          <div className="prose prose-sm prose-invert max-w-none prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
          </div>
        )}
      </div>
    );
  }

  // ---- Tool part (fetchMetaTags) ----
  if (part.type === 'tool-fetchMetaTags') {
    return <ToolCallCard part={part as unknown as ToolPart} />;
  }

  return null;
}
