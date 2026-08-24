// app/components/TypingDots.tsx
export function TypingDots() {
  return (
    <div className="flex gap-1 items-center py-0.5" role="status" aria-label="Assistant is typing">
      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
    </div>
  );
}
