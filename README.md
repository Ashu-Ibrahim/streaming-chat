# Streaming AI Chat with Tool Calling

A streaming chat interface built with Next.js and the Vercel AI SDK, featuring real-time token streaming and server-side tool calling with typed lifecycle states.

## Live Demo
https://streaming-chat-theta.vercel.app/

## Features

- Token-by-token streaming responses
- Working stop button (generation halts without breaking app state)
- Multi-turn conversation
- Server-side tool calling with 4 distinct visual states
- Mobile-friendly, dark-themed UI
- Safe markdown rendering (buffers incomplete streamed markdown)

> **Note:** The chat is currently running in demo mode with simulated AI text responses (API billing isn't set up yet). However, the **tool call itself is fully real** — sending a URL triggers an actual live fetch of that website's meta tags. The full Claude/Anthropic integration is written and commented in `app/api/chat/route.ts`, ready to activate once API credits are available.

## Tool: `fetchMetaTags`

**File:** `lib/tools/fetch-meta-tags.ts`

Fetches SEO-relevant meta tags from any public website URL — title, description, Open Graph image, and favicon. Triggered automatically when a message contains a URL.

### Input Schema (Zod)

```typescript
z.object({
  url: z.string().describe(
    'The full website URL to analyze, including https:// (e.g. https://example.com)'
  ),
})
```

### Return Shape

```typescript
type MetaTagsResult = {
  url: string;
  title: string | null;
  description: string | null;
  ogImage: string | null;
  favicon: string | null;
};
```

### Error Handling

Throws a descriptive `Error` in three cases, all rendered as a designed error card (not a crash):
- Invalid URL format
- Site unreachable / non-OK HTTP response
- Request timeout (5 second limit)

### Tool Lifecycle States

The UI renders four distinct visual states for every tool call (see `ToolCallCard` in `app/page.tsx`):

| State | Visual | Meaning |
|---|---|---|
| `input-streaming` | Grey pulsing card | Tool input is being prepared |
| `input-available` | Indigo card with spinner | Tool is running with the given URL |
| `output-available` | Rich card with image, title, description | Tool succeeded — result rendered as a real component |
| `output-error` | Red card with error message | Tool failed — human-readable error, no crash |

## Tech Stack

- Next.js (App Router)
- React + TypeScript
- Tailwind CSS
- Vercel AI SDK (`ai`, `@ai-sdk/react`, `@ai-sdk/anthropic`)
- Zod (tool schema validation)
- react-markdown + remark-gfm (safe markdown rendering)

## Project Structure