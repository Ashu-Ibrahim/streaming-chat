// e2e/chat-flow.spec.ts
//
// Covers the primary flow: type a message, send it, watch the assistant's
// reply stream in. The AI route is mocked at the network layer (page.route)
// so this test never depends on real model output or an API key — it
// exercises the exact Server-Sent-Events wire protocol the app's route
// handler produces (see app/api/chat/route.ts + the `ai` package's
// createUIMessageStreamResponse), just with fixture data.

import { test, expect } from '@playwright/test';

// Builds one SSE frame in the exact shape the AI SDK's UI message stream uses.
function sse(chunk: Record<string, unknown>) {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

function mockChatStream(body: string) {
  return {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'x-vercel-ai-ui-message-stream': 'v1',
    },
    body,
  };
}

test.describe('primary chat flow', () => {
  test('user sends a message and sees the streamed assistant reply appear', async ({ page }) => {
    // Mock the AI route — never hits the real API.
    await page.route('**/api/chat', async (route) => {
      const messageId = 'assistant-msg-1';
      const words = ['Hello!', ' This', ' is', ' a', ' mocked', ' streamed', ' reply.'];
      let body = sse({ type: 'start', messageId });
      body += sse({ type: 'text-start', id: messageId });
      for (const word of words) {
        body += sse({ type: 'text-delta', id: messageId, delta: word });
      }
      body += sse({ type: 'text-end', id: messageId });
      body += sse({ type: 'finish' });
      body += 'data: [DONE]\n\n';

      await route.fulfill(mockChatStream(body));
    });

    await page.goto('/');

    // Empty state is visible first.
    await expect(page.getByText('Start a conversation')).toBeVisible();

    const textbox = page.getByRole('textbox', { name: /message/i });
    await textbox.fill('Hi there');

    const sendButton = page.getByRole('button', { name: /send message/i });
    await expect(sendButton).toBeEnabled();
    await sendButton.click();

    // The user's own message appears immediately.
    await expect(page.getByText('Hi there')).toBeVisible();

    // Send morphs into Stop while the (mocked) response streams in.
    await expect(page.getByRole('button', { name: /stop generating/i })).toBeVisible();

    // The streamed assistant reply eventually renders in full.
    await expect(page.getByText('Hello! This is a mocked streamed reply.')).toBeVisible({
      timeout: 10_000,
    });

    // Once finished, Stop reverts back to Send, ready for the next turn.
    await expect(page.getByRole('button', { name: /send message/i })).toBeVisible();
  });

  test('a tool-call response renders the fetched meta tags as a result card', async ({ page }) => {
    await page.route('**/api/chat', async (route) => {
      const messageId = 'assistant-msg-2';
      const toolCallId = 'tool-1';
      let body = sse({ type: 'start', messageId });
      body += sse({ type: 'text-start', id: messageId });
      body += sse({ type: 'text-delta', id: messageId, delta: 'Let me look that up for you... ' });
      body += sse({ type: 'text-end', id: messageId });
      body += sse({ type: 'tool-input-available', toolCallId, toolName: 'fetchMetaTags', input: { url: 'https://example.com' } });
      body += sse({
        type: 'tool-output-available',
        toolCallId,
        output: {
          url: 'https://example.com',
          title: 'Example Domain',
          description: 'A page used for illustrative examples.',
          ogImage: null,
          favicon: null,
        },
      });
      body += sse({ type: 'finish' });
      body += 'data: [DONE]\n\n';

      await route.fulfill(mockChatStream(body));
    });

    await page.goto('/');
    await page.getByRole('textbox', { name: /message/i }).fill('https://example.com');
    await page.getByRole('button', { name: /send message/i }).click();

    await expect(page.getByRole('heading', { name: 'Example Domain' })).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText('A page used for illustrative examples.')).toBeVisible();
  });
});
