/**
 * The layout's content column (`specs/06-frontend-app.md`, "Layout and navigation").
 *
 * The header's row and the page's content are the same column — centred, at most `max-w-5xl`, with
 * the page's horizontal padding — so its width is stated here rather than in each region. `w-full`
 * belongs to the column rather than to either region: as a flex item `mx-auto` suppresses
 * `align-items: stretch`, so without it a child narrows to its content instead of filling the
 * column. The screens still to come read it too, which is what keeps their content aligned with the
 * header above them.
 */
export const PAGE_COLUMN = 'mx-auto w-full max-w-5xl px-4';
