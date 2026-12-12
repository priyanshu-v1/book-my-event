import type { ReactNode } from 'react';

import { cn } from '../lib/cn';

/** How a field's message reads: a hint, or the refusal that marks the field invalid. */
export type FieldTone = 'hint' | 'error';

interface FieldProps {
  /** The control's id, which the label points at. */
  id: string;
  label: string;
  /** What the field has to say — a hint, or the API's refusal. */
  message?: string;
  /** The message element's id, so the control can name it as its own description. */
  messageId?: string;
  tone?: FieldTone;
  children: ReactNode;
}

/**
 * The shared field wrapper (`specs/06`, "Shared components" and "Accessibility").
 *
 * It ties a label and a message to whatever control it wraps, so a text input and a select state
 * themselves alike and a screen only says where a field is required and what the API refused. The
 * control keeps its own `aria-describedby` and `aria-invalid`, because those describe the control
 * rather than the wrapper around it.
 */
export function Field({ id, label, message, messageId, tone = 'hint', children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-small font-medium text-ink">
        {label}
      </label>
      {children}
      {message ? (
        <p
          id={messageId}
          className={cn('text-small', tone === 'error' ? 'text-danger' : 'text-ink-muted')}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
