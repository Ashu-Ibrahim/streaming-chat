// app/api/chat/route.ts
//
// ⚠️ MOCK VERSION — abhi real Claude API call nahi ho rahi (billing setup nahi hai)
// Jab credits available hon, is file ko "REAL VERSION" (neeche comment mein) se replace karna hai

import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from 'ai';

export const maxDuration = 30;

const FAKE_RESPONSES = [
  "Hey there! I'm currently running in **demo mode** since the API credits aren't set up yet, but this is exactly how streaming will look once it's connected. Notice how the text appears gradually — that's the same token-by-token effect you'll get from the real Claude API.",
  "Great question! Let me walk you through this. First, we'd analyze the context. Then, we'd generate a thoughtful response. This mock stream simulates that exact behavior so you can perfect your UI, animations, and scroll handling before the real API is wired up.",
  "I understand what you're asking. Here's a breakdown:\n\n1. This is a **mock streaming response**\n2. It simulates real token-by-token delivery\n3. Your UI, stop button, and auto-scroll all work exactly the same way\n\nOnce billing is set up, swap this file back and everything just works.",
  "Good question! Under the hood, the server opens a stream connection and sends small chunks of text as they're generated — instead of waiting for the *whole* response and sending it all at once. The `useChat` hook on the client listens for these chunks and updates the UI in real time, which is what creates that typewriter effect you're seeing.",
  "Sure, happy to explain! Streaming works by breaking the response into small pieces (called **tokens**) and sending each one to the browser as soon as it's ready, rather than waiting for the full answer. That's why you see text appear gradually instead of all at once — and why you can hit *Stop* mid-response.",
];

// Har baar ek naya response chuno, lekin pichle wale se alag —
// taake ek hi jawab baar baar repeat na ho
let lastIndex = -1;
function getRandomResponse() {
  let index;
  do {
    index = Math.floor(Math.random() * FAKE_RESPONSES.length);
  } while (index === lastIndex && FAKE_RESPONSES.length > 1);
  lastIndex = index;
  return FAKE_RESPONSES[index];
}

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const responseText = getRandomResponse();
  const words = responseText.split(' ');

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const messageId = crypto.randomUUID();
      await new Promise((resolve) => setTimeout(resolve, 600));
      writer.write({ type: 'text-start', id: messageId });

      for (const word of words) {
        writer.write({ type: 'text-delta', id: messageId, delta: word + ' ' });
        await new Promise((resolve) => setTimeout(resolve, 40));
      }

      writer.write({ type: 'text-end', id: messageId });
    },
  });

  return createUIMessageStreamResponse({ stream });
}

/* 
  ==========================================
  REAL VERSION (jab billing/credits ho jaye):
  ==========================================
  
  import { anthropic } from '@ai-sdk/anthropic';
  import { streamText, convertToModelMessages, type UIMessage } from 'ai';
  import { AI_MODEL, MAX_TOKENS, SYSTEM_PROMPT } from '@/lib/ai-config';

  export const maxDuration = 30;

  export async function POST(req: Request) {
    const { messages }: { messages: UIMessage[] } = await req.json();

    const result = streamText({
      model: anthropic(AI_MODEL),
      system: SYSTEM_PROMPT,
      maxOutputTokens: MAX_TOKENS,
      messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
  }
*/