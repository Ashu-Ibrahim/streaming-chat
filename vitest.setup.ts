import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom doesn't implement scrollIntoView — ChatPage's auto-scroll effect calls
// it on every message update, so without this stub every page-level render
// throws. This is exactly the kind of environment gap real usage never hits
// (a real browser always has it) but tests do.
if (!window.HTMLElement.prototype.scrollIntoView) {
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
}

// React Testing Library doesn't auto-cleanup outside of Jest's global afterEach,
// so we do it explicitly to keep tests isolated from one another.
afterEach(() => {
  cleanup();
});
