/**
 * The locale the app writes in (`specs/06-frontend-app.md`, "Dashboard and search" 5 and business
 * rule 3).
 *
 * Every amount is written as Indian rupees with the digit grouping an Indian reader expects, and
 * every instant is written the way the viewer's own zone writes it; both readings go through the
 * platform's formatter, and the locale is stated once here rather than named again by each helper,
 * so money and time cannot come to be written in two different spellings.
 */
export const APP_LOCALE = 'en-IN';
