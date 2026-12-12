/**
 * The resting surface a screen's state sits on (`specs/06-frontend-app.md`, "Feedback and states").
 *
 * The empty state and the error state are the same surface — a raised card, a hairline border and
 * room around a short, centred message — so it is stated once here and each state adds only what it
 * has to say. The loading state is not it: that one holds placeholder shapes rather than a message,
 * and the screen it loads for shapes them.
 */
export const STATE_SURFACE = 'rounded-card border border-line bg-surface p-8 text-center';
