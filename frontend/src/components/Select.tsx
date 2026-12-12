import type { SelectHTMLAttributes } from 'react';

import { cn } from '../lib/cn';
import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
import { Field } from './Field';
import type { FieldTone } from './Field';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  /** What the field has to say — a hint, or the API's refusal. */
  message?: string;
  tone?: FieldTone;
}

/**
 * The shared select (`specs/06`, "Shared components").
 *
 * It states itself exactly as a text input does — a label, an optional message, an invalid state —
 * which is what lets a form treat the two alike, while the options stay the caller's: the filter bar
 * and the event form each name their own choices. The look and the wiring the two share live in
 * `lib/fieldControl.ts`.
 */
export function Select({
  label,
  message,
  tone = 'hint',
  className,
  id,
  children,
  ...select
}: SelectProps) {
  const { controlId, messageId, invalid } = useFieldControl(id, message, tone);

  return (
    <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
      <select
        id={controlId}
        aria-invalid={invalid || undefined}
        aria-describedby={messageId}
        className={cn(fieldControlClasses(invalid), className)}
        {...select}
      >
        {children}
      </select>
    </Field>
  );
}
