import { APP_LOCALE } from './locale';

/**
 * How the app writes an amount (`specs/06-frontend-app.md`, business rule 3).
 *
 * Money arrives as a JSON number with two decimals (`specs/01-data-model.md`) and is displayed as
 * Indian rupees with the grouping an Indian reader expects, so a card and a booking entry state a
 * price the same way. It is a display helper and nothing more: the amount it is given is the one the
 * API sent, and the only arithmetic the client ever does — the booking preview — is exact hundredths
 * and belongs to the screen that shows it.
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
