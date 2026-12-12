/**
 * Joins the class names a component composes, dropping anything falsy.
 *
 * It exists so a component states its conditional classes in one expression instead of building
 * strings by hand, and it deliberately does no more than that: with no `tailwind-merge` in the
 * bundle, a caller's `className` is appended rather than reconciled, so the foundation's components
 * only ever compose classes that do not fight one another.
 */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values
    .filter((value): value is string => typeof value === 'string' && value !== '')
    .join(' ');
}
