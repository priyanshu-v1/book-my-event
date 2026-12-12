import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EVENT_CATEGORIES } from '../types/event';
import { CategoryMotif } from './CategoryMotif';

/**
 * The category artwork's contract (`specs/06`, "Category treatments").
 *
 * The case walks the contract's own list of categories, so a treatment cannot be written for a value
 * the API never answers or left out for one it does — and the map that backs it is typed by
 * `EventCategory`, which makes a missing treatment a compile error rather than a blank card. What is
 * asserted is that the drawing is decoration: it is the card's imagery rather than information, so
 * it is hidden from assistive technology and can never be focused. The colours and the shapes are
 * the theme's business, proved by the production build.
 */
describe('CategoryMotif', () => {
  it('draws a treatment for every category without announcing it', () => {
    for (const category of EVENT_CATEGORIES) {
      const { container, unmount } = render(<CategoryMotif category={category} />);
      const motif = container.querySelector('svg');

      expect(motif, category).toHaveAttribute('aria-hidden', 'true');
      expect(motif, category).toHaveAttribute('focusable', 'false');

      unmount();
    }
  });
});
