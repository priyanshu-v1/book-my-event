import { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';

import { cn } from '../lib/cn';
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
 * and the event form each name their own choices.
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
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const messageId = `${selectId}-message`;
  const invalid = tone === 'error';

  return (
    <Field
      id={selectId}
      label={label}
      message={message}
      messageId={message ? messageId : undefined}
      tone={tone}
    >
      <select
        id={selectId}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
          'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-60',
          invalid && 'border-danger',
          className,
        )}
        {...select}
      >
        {children}
      </select>
    </Field>
  );
}
