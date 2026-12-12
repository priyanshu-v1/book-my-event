import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Badge } from './Badge';

/**
 * The shared badge's contract (`specs/06`, "Colour roles" and "Accessibility").
 *
 * The one rule a badge carries is that a status is never signalled by colour alone (`specs/06`), so
 * every case asks for the words: whatever tone the badge is given, it still says what it means. The
 * tone's colour is the theme's business and is proved by the production build.
 */
describe('Badge', () => {
  it('shows the words it is given as text, not as a colour', () => {
    render(<Badge tone="success">Confirmed</Badge>);

    expect(screen.getByText('Confirmed')).toBeVisible();
  });

  it('keeps the words for every other tone it supports', () => {
    const tones = ['neutral', 'warning', 'danger', 'cancelled'] as const;

    for (const tone of tones) {
      const { unmount } = render(<Badge tone={tone}>Confirmed</Badge>);

      expect(screen.getByText('Confirmed'), tone).toBeVisible();

      unmount();
    }
  });
});
