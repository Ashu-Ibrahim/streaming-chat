// app/api/chat/route.ts
//
// ⚠️ MOCK MODE — abhi real Claude API call nahi ho rahi (billing setup nahi hai)
// Lekin tool call REAL hai — agar tum URL bhejoge, ye asal mein us website ko
// fetch karke uske meta tags nikaalega. Sirf "AI ka decision making" mock hai:
// hum khud check karte hain ke message mein URL hai ya nahi, aur uske hisab se
// tool ko manually trigger karte hain (jo real Claude khud karta, jab connected ho).
//
// TEST TRIGGERS (FE-08 error handling ke liye):
//   "test:error"  → mid-stream failure simulate karta hai
//   "test:429"    → rate limit error simulate karta hai

import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  type UIMessage,
} from 'ai';
import { fetchMetaTags } from '@/lib/tools/fetch-meta-tags';

export const maxDuration = 30;

// Generic (non-URL) fallback responses — pichle assignment jaisa
const FAKE_RESPONSES = [
  "Hey! I'm running in **demo mode** right now. Try sending me a website URL (like `https://example.com`) and I'll fetch its meta tags for you using a live tool call!",
  "Hi there — I can analyze websites for you. Send me a URL and I'll pull its title, description, and preview image using a real tool.",
];

function getRandomResponse() {
  return FAKE_RESPONSES[Math.floor(Math.random() * FAKE_RESPONSES.length)];
}

// Message ke text mein URL dhundo (simple regex se)
function extractUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s]+/);
  return match ? match[0] : null;
}

// Testing ke liye special trigger phrases — taake hum jaan-boojh kar
// failure states dikha sakein (evaluation/recording ke liye)
function checkTestTriggers(text: string): 'error' | 'ratelimit' | null {
  const lower = text.toLowerCase();
  if (lower.includes('test:error')) return 'error';
  if (lower.includes('test:429')) return 'ratelimit';
  return null;
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const lastMessage = messages[messages.length - 1];
  const lastText =
    lastMessage?.parts
      ?.filter((p): p is Extract<UIMessage['parts'][number], { type: 'text' }> => p.type === 'text')
      .map((p) => p.text)
      .join('') ?? '';

  const url = extractUrl(lastText);
  const testTrigger = checkTestTriggers(lastText);

  // ---- Rate limit simulate karo ----
  if (testTrigger === 'ratelimit') {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded. Please wait a moment and try again.' }),
      { status: 429, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const messageId = crypto.randomUUID();

      // ---- Mid-stream error simulate karo ----
      if (testTrigger === 'error') {
        writer.write({ type: 'text-start', id: messageId });
        writer.write({ type: 'text-delta', id: messageId, delta: 'Let me think about that' });
        await new Promise((r) => setTimeout(r, 800));
        throw new Error('Simulated mid-stream failure — the model connection was interrupted.');
      }

      // ---- CASE 1: URL mila — tool call simulate karo ----
      if (url) {
        const toolCallId = crypto.randomUUID();

        // Chhota sa intro text pehle
        writer.write({ type: 'text-start', id: messageId });
        writer.write({
          type: 'text-delta',
          id: messageId,
          delta: `Let me look that up for you... `,
        });
        writer.write({ type: 'text-end', id: messageId });

        // ---- STATE 1: input-streaming ----
        // Tool ko input mil raha hai (jaise typing ho rahi ho)
        writer.write({
          type: 'tool-input-start',
          toolCallId,
          toolName: 'fetchMetaTags',
        });

        await new Promise((r) => setTimeout(r, 400)); // thoda delay, feel real

        writer.write({
          type: 'tool-input-delta',
          toolCallId,
          inputTextDelta: JSON.stringify({ url }),
        });

        // ---- STATE 2: input-available ----
        // Poora input mil gaya, ab tool chalega
        writer.write({
          type: 'tool-input-available',
          toolCallId,
          toolName: 'fetchMetaTags',
          input: { url },
        });

        await new Promise((r) => setTimeout(r, 300));

        // ---- STATE 3 or 4: output-available / output-error ----
        try {
          const result = await fetchMetaTags({ url });
          writer.write({
            type: 'tool-output-available',
            toolCallId,
            output: result,
          });
        } catch (err) {
          writer.write({
            type: 'tool-output-error',
            toolCallId,
            errorText: err instanceof Error ? err.message : 'Something went wrong.',
          });
        }

        return;
      }

      // ---- CASE 2: No URL — normal fake text response ----
      await new Promise((r) => setTimeout(r, 500));
      const responseText = getRandomResponse();
      const words = responseText.split(' ');

      writer.write({ type: 'text-start', id: messageId });
      for (const word of words) {
        writer.write({ type: 'text-delta', id: messageId, delta: word + ' ' });
        await new Promise((r) => setTimeout(r, 30));
      }
      writer.write({ type: 'text-end', id: messageId });
    },
  });

  return createUIMessageStreamResponse({ stream });
}

/* 
  ==========================================
  REAL VERSION (jab Claude billing ho jaye):
  ==========================================
  Is version mein Claude khud decide karega kab tool call karna hai —
  humein manually URL detect karke trigger nahi karna padega.

  import { anthropic } from '@ai-sdk/anthropic';
  import { streamText, convertToModelMessages, tool, type UIMessage } from 'ai';
  import { AI_MODEL, MAX_TOKENS, SYSTEM_PROMPT } from '@/lib/ai-config';
  import { fetchMetaTagsSchema, fetchMetaTags } from '@/lib/tools/fetch-meta-tags';

  export const maxDuration = 30;

  export async function POST(req: Request) {
    const { messages }: { messages: UIMessage[] } = await req.json();

    const result = streamText({
      model: anthropic(AI_MODEL),
      system: SYSTEM_PROMPT,
      maxOutputTokens: MAX_TOKENS,
      messages: await convertToModelMessages(messages),
      tools: {
        fetchMetaTags: tool({
          description: 'Fetch SEO meta tags (title, description, OG image) from a website URL.',
          inputSchema: fetchMetaTagsSchema,
          execute: fetchMetaTags,
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  }
*/