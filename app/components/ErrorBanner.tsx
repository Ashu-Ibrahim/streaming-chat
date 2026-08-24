// app/components/ErrorBanner.tsx
import { Avatar } from './Avatar';

// Route handler kabhi kabhi raw JSON error bhejta hai (jaise 429 rate limit) —
// ye function usay clean, readable message mein convert karta hai
export function parseErrorMessage(raw: string | undefined): string {
  if (!raw) return "The response failed to complete. Your message wasn't lost.";

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error) return parsed.error;
  } catch {
    // JSON nahi tha, raw text hi use karo
  }

  return raw;
}

export function ErrorBanner({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div className="flex items-end gap-2 animate-message-in" role="alert">
      <Avatar role="assistant" />
      <div className="border border-red-800 bg-red-950/30 rounded-2xl rounded-bl-sm px-4 py-3 max-w-[85%] sm:max-w-[75%]">
        <p className="text-xs font-medium text-red-300 mb-1">Something went wrong</p>
        <p className="text-xs text-red-400/80 mb-3">{parseErrorMessage(message)}</p>
        <button
          onClick={onRetry}
          className="text-xs font-medium bg-red-900/60 hover:bg-red-900 text-red-200 px-3 py-1.5 rounded-full transition-colors"
        >
          ↻ Retry last message
        </button>
      </div>
    </div>
  );
}
