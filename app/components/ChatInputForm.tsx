// app/components/ChatInputForm.tsx
//
// The "validated form" referenced in the testing brief.
// Validation rules:
//   - Send is disabled when the trimmed input is empty.
//   - Send is disabled while a response is loading (submitted/streaming).
//   - Enter submits; Shift+Enter inserts a newline instead.
//   - While loading, the send button is replaced by a Stop button.

type ChatInputFormProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isLoading: boolean;
};

export function ChatInputForm({ value, onChange, onSubmit, onStop, isLoading }: ChatInputFormProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || isLoading) return;
    onSubmit();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-gray-800 bg-gray-900 px-4 py-3 shrink-0"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="max-w-3xl mx-auto flex gap-2 items-end">
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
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
            onClick={onStop}
            className="rounded-full bg-red-500 hover:bg-red-600 text-white w-11 h-11 shrink-0 flex items-center justify-center transition-colors"
            aria-label="Stop generating"
          >
            <span className="w-3 h-3 bg-white rounded-sm" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!value.trim()}
            className="rounded-full bg-indigo-600 hover:bg-indigo-700 text-white w-11 h-11 shrink-0 flex items-center justify-center disabled:opacity-40 transition-colors"
            aria-label="Send message"
          >
            ↑
          </button>
        )}
      </div>
    </form>
  );
}
