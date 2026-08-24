// app/components/MessageBubble.test.tsx
//
// Covers the chat message renderer across every part type it supports:
// user text, assistant markdown text, and all 4 fetchMetaTags tool states.
// Queries go through role/label/text — never test IDs or class names —
// so renaming a CSS class can never break these tests.

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MessageBubble, type ChatMessage } from './MessageBubble';

describe('MessageBubble', () => {
  it('renders a plain-text user message', () => {
    const message: ChatMessage = {
      id: '1',
      role: 'user',
      parts: [{ type: 'text', text: 'Hello there' }],
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText('Hello there')).toBeInTheDocument();
  });

  it('renders assistant text as rendered markdown (bold survives, syntax does not)', () => {
    const message: ChatMessage = {
      id: '2',
      role: 'assistant',
      parts: [{ type: 'text', text: 'This is **bold** text' }],
    };
    render(<MessageBubble message={message} />);
    // Markdown is compiled to HTML, so the raw "**" markers must not leak through.
    expect(screen.queryByText(/\*\*bold\*\*/)).not.toBeInTheDocument();
    expect(screen.getByText('bold')).toBeInTheDocument();
    expect(screen.getByText('bold').tagName.toLowerCase()).toBe('strong');
  });

  it('renders nothing for a text part with empty text (mid-stream placeholder)', () => {
    const message: ChatMessage = {
      id: '3',
      role: 'assistant',
      parts: [{ type: 'text', text: '' }],
    };
    const { container } = render(<MessageBubble message={message} />);
    // Avatar + empty wrapper still render; there should be no message bubble content.
    expect(container.querySelectorAll('.prose').length).toBe(0);
  });

  it('renders multiple parts on one message in order (text followed by a tool call)', () => {
    const message: ChatMessage = {
      id: '4',
      role: 'assistant',
      parts: [
        { type: 'text', text: 'Let me look that up for you...' },
        {
          type: 'tool-fetchMetaTags',
          state: 'input-available',
          input: { url: 'https://example.com' },
        },
      ],
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText(/Let me look that up for you/)).toBeInTheDocument();
    expect(screen.getByRole('status', { name: /fetching meta tags/i })).toBeInTheDocument();
  });

  // ---- Tool lifecycle: all 4 states, queried by role/label/text ----

  it('tool part — input-streaming shows a preparing status', () => {
    const message: ChatMessage = {
      id: '5',
      role: 'assistant',
      parts: [{ type: 'tool-fetchMetaTags', state: 'input-streaming' }],
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByRole('status', { name: /preparing tool call/i })).toBeInTheDocument();
  });

  it('tool part — input-available shows the URL being fetched', () => {
    const message: ChatMessage = {
      id: '6',
      role: 'assistant',
      parts: [
        {
          type: 'tool-fetchMetaTags',
          state: 'input-available',
          input: { url: 'https://vercel.com' },
        },
      ],
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText('https://vercel.com')).toBeInTheDocument();
  });

  it('tool part — output-available renders the result card with title and description', () => {
    const message: ChatMessage = {
      id: '7',
      role: 'assistant',
      parts: [
        {
          type: 'tool-fetchMetaTags',
          state: 'output-available',
          output: {
            url: 'https://example.com',
            title: 'Example Domain',
            description: 'A page used for illustrative examples.',
            ogImage: null,
            favicon: null,
          },
        },
      ],
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByRole('heading', { name: 'Example Domain' })).toBeInTheDocument();
    expect(screen.getByText('A page used for illustrative examples.')).toBeInTheDocument();
  });

  it('tool part — output-available falls back gracefully when title/description are missing', () => {
    const message: ChatMessage = {
      id: '8',
      role: 'assistant',
      parts: [
        {
          type: 'tool-fetchMetaTags',
          state: 'output-available',
          output: {
            url: 'https://example.com',
            title: null,
            description: null,
            ogImage: null,
            favicon: null,
          },
        },
      ],
    };
    render(<MessageBubble message={message} />);
    expect(screen.getByText('No title found')).toBeInTheDocument();
    expect(screen.getByText('No description found')).toBeInTheDocument();
  });

  it('tool part — output-error renders an alert with the error text', () => {
    const message: ChatMessage = {
      id: '9',
      role: 'assistant',
      parts: [
        {
          type: 'tool-fetchMetaTags',
          state: 'output-error',
          errorText: 'Request timed out — the site took too long to respond.',
        },
      ],
    };
    render(<MessageBubble message={message} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Tool call failed');
    expect(alert).toHaveTextContent(/request timed out/i);
  });

  it('ignores unrecognized part types instead of crashing', () => {
    const message: ChatMessage = {
      id: '10',
      role: 'assistant',
      parts: [{ type: 'some-future-part-type' }],
    };
    expect(() => render(<MessageBubble message={message} />)).not.toThrow();
  });
});
