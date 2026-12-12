import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';

// The scaffold's first contract: the shell renders the product name, and this suite runs in a jsdom
// environment with the jest-dom matchers registered (src/test/setup.ts).
describe('App', () => {
  it('shows the product name as the page heading', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Book My Event' })).toBeVisible();
  });
});
