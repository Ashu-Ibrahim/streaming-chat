// app/components/ToolCallCard.test.tsx
//
// The "tool-result component" — tested directly and in isolation from the
// message renderer, since it's the highest-risk piece: it's the only place
// this app renders live, third-party (fetched) content.

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ToolCallCard, MetaTagsResultCard } from './ToolCallCard';

describe('ToolCallCard', () => {
  it('renders a success card with an image when ogImage is present', () => {
    render(
      <MetaTagsResultCard
        result={{
          url: 'https://example.com',
          title: 'Example Domain',
          description: 'Illustrative examples in documents.',
          ogImage: 'https://example.com/og.png',
          favicon: 'https://example.com/favicon.ico',
        }}
      />
    );
    expect(screen.getByRole('heading', { name: 'Example Domain' })).toBeInTheDocument();
    // The OG image and favicon are decorative images (alt=""), which the
    // accessibility tree correctly exposes as role "presentation", not "img" —
    // so we query the presentation role rather than reaching for a class name.
    const images = screen.getAllByRole('presentation');
    expect(images.length).toBe(2); // og image + favicon

  });

  it('renders nothing when there is no result yet', () => {
    const { container } = render(<MetaTagsResultCard result={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('propagates output-error state up through ToolCallCard as an alert', () => {
    render(
      <ToolCallCard
        part={{
          state: 'output-error',
          errorText: '"not-a-url" is not a valid URL. Include the protocol, e.g. https://example.com',
        }}
      />
    );
    expect(screen.getByRole('alert')).toHaveTextContent(/not a valid url/i);
  });

  it('shows the input URL while the tool is running (input-available)', () => {
    render(
      <ToolCallCard
        part={{ state: 'input-available', input: { url: 'https://github.com' } }}
      />
    );
    expect(screen.getByText('https://github.com')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/fetching meta tags/i);
  });

  it('returns null for an unknown state instead of throwing', () => {
    // @ts-expect-error — intentionally testing an invalid/unexpected state
    const { container } = render(<ToolCallCard part={{ state: 'something-else' }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
