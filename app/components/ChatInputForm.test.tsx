// app/components/ChatInputForm.test.tsx
//
// Covers the validated form's rules: empty input can't be sent, Enter submits,
// Shift+Enter doesn't, and loading swaps Send for Stop. Queried by role/label.

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ChatInputForm } from './ChatInputForm';

// Small controlled-input wrapper so tests can type into the textarea
// the same way a real parent component (ChatPage) would drive it.
function ControlledForm({
  onSubmit,
  onStop,
  isLoading = false,
}: {
  onSubmit: () => void;
  onStop?: () => void;
  isLoading?: boolean;
}) {
  const [value, setValue] = useState('');
  return (
    <ChatInputForm
      value={value}
      onChange={setValue}
      onSubmit={() => {
        onSubmit();
        setValue('');
      }}
      onStop={onStop ?? (() => {})}
      isLoading={isLoading}
    />
  );
}

describe('ChatInputForm', () => {
  it('disables the send button when the input is empty', () => {
    render(<ControlledForm onSubmit={vi.fn()} />);
    expect(screen.getByRole('button', { name: /send message/i })).toBeDisabled();
  });

  it('enables the send button once the user types non-whitespace text', async () => {
    const user = userEvent.setup();
    render(<ControlledForm onSubmit={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: /message/i }), 'Hello');
    expect(screen.getByRole('button', { name: /send message/i })).toBeEnabled();
  });

  it('keeps the send button disabled for whitespace-only input', async () => {
    const user = userEvent.setup();
    render(<ControlledForm onSubmit={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: /message/i }), '   ');
    expect(screen.getByRole('button', { name: /send message/i })).toBeDisabled();
  });

  it('submits when the send button is clicked with valid text', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ControlledForm onSubmit={onSubmit} />);
    await user.type(screen.getByRole('textbox', { name: /message/i }), 'Hello there');
    await user.click(screen.getByRole('button', { name: /send message/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submits on Enter without needing to click the button', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ControlledForm onSubmit={onSubmit} />);
    await user.type(screen.getByRole('textbox', { name: /message/i }), 'Hello{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not submit on Shift+Enter (inserts a newline instead)', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ControlledForm onSubmit={onSubmit} />);
    const textbox = screen.getByRole('textbox', { name: /message/i });
    await user.type(textbox, 'Line one{Shift>}{Enter}{/Shift}Line two');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows a Stop button instead of Send while loading, and disables the textbox', () => {
    render(<ControlledForm onSubmit={vi.fn()} isLoading />);
    expect(screen.getByRole('button', { name: /stop generating/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /send message/i })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /message/i })).toBeDisabled();
  });

  it('calls onStop when the Stop button is clicked', async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();
    render(<ControlledForm onSubmit={vi.fn()} onStop={onStop} isLoading />);
    await user.click(screen.getByRole('button', { name: /stop generating/i }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});
