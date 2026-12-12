/**
 * The foundation's one keyboard-focus treatment (`specs/06-frontend-app.md`, "Accessibility": focus is
 * always visible, using the primary accent).
 *
 * Every control that can be reached by keyboard wears this ring, so it is stated once here rather than
 * restated by each control that can be focused. A control with no border of its own may also lift the
 * ring clear of the surface beneath it — the button does, with the two `focus-visible:ring-offset-*`
 * classes it names itself — because that offset is about its own borderless surface, not about the
 * ring.
 */
export const FOCUS_RING =
  'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
