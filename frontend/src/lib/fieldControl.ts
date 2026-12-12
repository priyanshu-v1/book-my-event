import { useId } from 'react';

import type { FieldTone } from '../components/Field';
import { cn } from './cn';
import { FOCUS_RING } from './focusRing';

/**
 * The look every control inside a `Field` wears (`specs/06`, "Shared components").
 *
 * The wrapper in `components/Field.tsx` owns the label and the message; this is the other half of the
 * same treatment — how the control itself is drawn, and how it shows that it is the field a message is
 * about. Stating it once is what keeps a text input and a select looking alike, and it is what puts
 * the refusal border in one place rather than in each control.
 */
export function fieldControlClasses(invalid: boolean): string {
  return cn(
    'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
    FOCUS_RING,
    'disabled:cursor-not-allowed disabled:opacity-60',
    invalid && 'border-danger',
  );
}

/**
 * The ids and the state a control inside a `Field` is wired with (`specs/06`, "Accessibility").
 *
 * The label points at the control and the message describes it, so the two ids have to agree, and the
 * message's id exists only when there is a message to describe the control with. Deriving them here
 * means a control states nothing about its own wiring: it hands the ids back to the wrapper and
 * describes itself with them, and the rule that a refusal is a `tone` of `error` is read once.
 *
 * `FieldTone` is imported from the wrapper's module rather than declared again, because the tone
 * describes the message the wrapper renders; being a type, the import adds nothing to the bundle.
 */
export function useFieldControl(
  id: string | undefined,
  message: string | undefined,
  tone: FieldTone,
) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const invalid = tone === 'error';

  return { controlId, messageId: message ? `${controlId}-message` : undefined, invalid };
}
