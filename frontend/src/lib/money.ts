import { APP_LOCALE } from './locale';

/**
 * How the app writes an amount (`specs/06-frontend-app.md`, business rule 3).
 *
 * Money arrives as a JSON number with two decimals (`specs/01-data-model.md`) and is displayed as
 * Indian rupees with the grouping an Indian reader expects, so a card and a booking entry state a
 * price the same way. It is a display helper: the amount it is given is the one the API sent, and
 * the dialog states whatever the helper writes.
 *
 * The one arithmetic the client does is here too — the booking preview (`previewTotal`) — because
 * money is arithmetic on hundredths wherever it is handled (`specs/06`, business rule 3).
 */
const AMOUNT = new Intl.NumberFormat(APP_LOCALE, {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** One amount, written as the rupees the API priced it in. */
export function formatMoney(amount: number): string {
  return AMOUNT.format(amount);
}

/**
 * The booking preview: one ticket's price multiplied by the count (`specs/06`, "Booking" 3).
 *
 * The arithmetic is on whole hundredths rather than on the two amounts as floating point numbers,
 * because a float product is not the amount the API would price that booking at: `19.99 * 3` is
 * `59.96999999999999` where the answer is `59.97`, and `0.1 * 3` is `0.30000000000000004` where it
 * is `0.3`. The price is read into hundredths once, multiplied as an integer, and read back.
 *
 * It is arithmetic and nothing more: the count arrives already checked (`lib/formChecks.ts`), and
 * the total a booking actually cost is the one the API returns for it ("Booking" 4), never a number
 * computed here.
 */
export function previewTotal(unitPrice: number, count: number): number {
  const hundredths = Math.round(unitPrice * 100);

  return (hundredths * count) / 100;
}
