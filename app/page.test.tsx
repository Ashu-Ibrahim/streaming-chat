// app/page.test.tsx
//
// Integration-level tests for the whole chat page. We mock `@ai-sdk/react`'s
// useChat hook directly rather than mocking the network stream byte-for-byte:
// useChat owns the fetch() call to /api/chat internally, so replacing the hook
// guarantees the real route is never hit while still exercising the exact
// same rendering path a real response would drive. A global fetch spy backs
// this up — if anything ever did try to reach the network, the test fails.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChatPage from './page';

const mockUseChat = vi.fn();

vi.mock('@ai-sdk/react', () => ({
  useChat: (...args: unknown[]) => mockUseChat(...args),
}));

function baseChatReturn(overrides: Partial<ReturnType<typeof mockUseChat>> = {}) {
  return {
    messages: [],
    sendMessage: vi.fn(),
    status: 'ready',
    stop: vi.fn(),
    error: undefined,
    regenerate: vi.fn(),
    ...overrides,
  };
}

describe('ChatPage', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let fetchSpy: any;

  beforeEach(() => {
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new Error('Network calls are not allowed in tests — mock useChat instead.'));
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    vi.clearAllMocks();
  });

  it('never calls the real network during rendering or interaction', async () => {
    const user = userEvent.setup();
    const sendMessage = vi.fn();
    mockUseChat.mockReturnValue(baseChatReturn({ sendMessage }));

    render(<ChatPage />);
    await user.type(screen.getByRole('textbox', { name: /message/i }), 'Hello');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    expect(sendMessage).toHaveBeenCalledWith({ text: 'Hello' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('pending state (status: submitted) shows the typing indicator', () => {
    mockUseChat.mockReturnValue(baseChatReturn({ status: 'submitted' }));
    render(<ChatPage />);
    expect(screen.getByRole('status', { name: /assistant is typing/i })).toBeInTheDocument();
  });

  it('streaming state renders partial assistant text as it arrives', () => {
    mockUseChat.mockReturnValue(
      baseChatReturn({
        status: 'streaming',
        messages: [
          {
            id: 'm1',
            role: 'assistant',
            parts: [{ type: 'text', text: 'Let me look that up for you...' }],
          },
        ],
      })
    );
    render(<ChatPage />);
    expect(screen.getByText(/let me look that up for you/i)).toBeInTheDocument();
    // While streaming, the textbox is disabled and Stop replaces Send.
    expect(screen.getByRole('button', { name: /stop generating/i })).toBeInTheDocument();
  });

  it('error state shows the error banner with a working retry button', async () => {
    const user = userEvent.setup();
    const regenerate = vi.fn();
    mockUseChat.mockReturnValue(
      baseChatReturn({
        error: new Error('Simulated mid-stream failure — the model connection was interrupted.'),
        regenerate,
      })
    );
    render(<ChatPage />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/something went wrong/i);
    expect(alert).toHaveTextContent(/simulated mid-stream failure/i);

    await user.click(screen.getByRole('button', { name: /retry last message/i }));
    expect(regenerate).toHaveBeenCalledTimes(1);
  });

  it('renders the empty state with example prompts when there are no messages', () => {
    mockUseChat.mockReturnValue(baseChatReturn());
    render(<ChatPage />);
    expect(screen.getByText(/start a conversation/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'https://github.com' })).toBeInTheDocument();
  });

  it('clicking an example prompt sends it as a message', async () => {
    const user = userEvent.setup();
    const sendMessage = vi.fn();
    mockUseChat.mockReturnValue(baseChatReturn({ sendMessage }));
    render(<ChatPage />);

    await user.click(screen.getByRole('button', { name: 'https://github.com' }));
    expect(sendMessage).toHaveBeenCalledWith({ text: 'https://github.com' });
  });
});
