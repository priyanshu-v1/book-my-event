import { useId } from 'react';
import type { InputHTMLAttributes } from 'react';

import { cn } from '../lib/cn';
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
 * `aria-invalid`, so nothing outside the component has to know an element's id.
 */
export function TextInput({
  label,
  message,
  tone = 'hint',
  className,
  id,
  ...input
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const invalid = tone === 'error';

  return (
    <Field
      id={inputId}
      label={label}
      message={message}
      messageId={message ? messageId : undefined}
      tone={tone}
    >
      <input
        id={inputId}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
          'placeholder:text-ink-muted',
          'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-60',
          invalid && 'border-danger',
          className,
        )}
        {...input}
      />
    </Field>
  );
}
