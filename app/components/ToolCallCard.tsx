// app/components/ToolCallCard.tsx
//
// Renders the 4 distinct lifecycle states of the fetchMetaTags tool call.
// This is the "tool-result component" referenced in the testing brief.

import type { MetaTagsResult } from '@/lib/tools/fetch-meta-tags';

export type ToolPart = {
  state: 'input-streaming' | 'input-available' | 'output-available' | 'output-error';
  input?: { url?: string };
  output?: MetaTagsResult;
  errorText?: string;
};

export function ToolCallCard({ part }: { part: ToolPart }) {
  const state = part.state;

  // ---- STATE 1: input-streaming ----
  if (state === 'input-streaming') {
    return (
      <div
        role="status"
        aria-label="Preparing tool call"
        className="border border-gray-700 bg-gray-800/50 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-3 animate-pulse"
      >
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
      <div
        role="status"
        aria-label="Fetching meta tags"
        className="border border-indigo-800 bg-indigo-950/40 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-3"
      >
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
      <div
        role="alert"
        className="border border-red-800 bg-red-950/30 rounded-2xl rounded-bl-sm px-4 py-3 flex items-start gap-3"
      >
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
export function MetaTagsResultCard({ result }: { result?: MetaTagsResult }) {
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
