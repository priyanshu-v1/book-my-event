import { describe, expect, it } from 'vitest';

import { previewTotal } from './money';

/**
 * The one amount the client calculates (`specs/06-frontend-app.md`, "Booking" 3 and business rule 3).
 *
 * A booking preview is the event's unit price multiplied by a ticket count, and that product has to
 * be in exact hundredths rather than in floating point: the API prices an event as a two-decimal
 * amount (`specs/01-data-model.md`), so the preview has to state the amount that price times that
 * count really is. A product taken in floats does not — `19.99 * 3` is `59.96999999999999` and
 * `0.1 * 3` is `0.30000000000000004` — which is what the second case below is for, beside the plain
 * amounts a preview has to get right as well.
 *
 * It is arithmetic and nothing more: the count arrives as a whole number the screen has already
 * checked (`lib/formChecks.ts`), the price is the one the API sent, and the total a booking actually
 * cost is the total the API returns for it (`specs/06`, "Booking" 4), never a number computed here.
 */
describe('preview total', () => {
  it('multiplies the price by the count', () => {
    expect(previewTotal(1250.5, 1)).toBe(1250.5);
    expect(previewTotal(1250.5, 3)).toBe(3751.5);
    expect(previewTotal(125000, 2)).toBe(250000);
  });

  it('keeps the product in exact hundredths', () => {
    expect(previewTotal(19.99, 3)).toBe(59.97);
    expect(previewTotal(0.1, 3)).toBe(0.3);
    expect(previewTotal(99.99, 7)).toBe(699.93);
  });
});
