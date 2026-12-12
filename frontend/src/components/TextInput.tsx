import type { InputHTMLAttributes } from 'react';

import { cn } from '../lib/cn';
import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
import { Field } from './Field';
import type { FieldTone } from './Field';

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** What the field has to say — a hint, or the API's refusal. */
  message?: string;
  tone?: FieldTone;
}

/**
 * The shared text input (`specs/06`, "Shared components" and "Accessibility").
 *
 * The label, the message and the invalid state are wired here rather than in every form that uses
 * it: a screen says where a field is required and what the API refused, and the input is what ties
 * that message to the control it belongs to. A refusal is read off the accessible description and
 * `aria-invalid`, so nothing outside the component has to know an element's id, and the look and the
 * wiring the input shares with the select live in `lib/fieldControl.ts`.
 */
export function TextInput({
  label,
  message,
  tone = 'hint',
  className,
  id,
  ...input
}: TextInputProps) {
  const { controlId, messageId, invalid } = useFieldControl(id, message, tone);

  return (
    <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
      <input
        id={controlId}
        aria-invalid={invalid || undefined}
        aria-describedby={messageId}
        className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}
        {...input}
      />
    </Field>
  );
}
