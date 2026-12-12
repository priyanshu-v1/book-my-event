import type { HTMLAttributes } from 'react';

import { cn } from '../lib/cn';
import { Button } from './Button';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

/**
 * Each tone's colours and the way it is announced: a refusal interrupts, anything else waits for a
 * pause in what a screen reader is already saying.
 */
const TONES: Record<NoticeTone, { role: 'status' | 'alert'; classes: string }> = {
  info: { role: 'status', classes: 'border-line bg-field text-ink-soft' },
  success: { role: 'status', classes: 'border-success/30 bg-success-soft text-success' },
  warning: { role: 'status', classes: 'border-warning/30 bg-warning-soft text-warning' },
  danger: { role: 'alert', classes: 'border-danger/30 bg-danger-soft text-danger' },
};

interface NoticeProps extends HTMLAttributes<HTMLDivElement> {
  tone?: NoticeTone;
  /** Given only where the screen wants the notice to be dismissible. */
  onDismiss?: () => void;
}

/**
 * The shared notice (`specs/06`, "Shared components" and "Feedback and states").
 *
 * It is where the app says whatever it has to say — a cleared session, a refused action, a filter the
 * API rejected — so the tone decides both the colours and whether the message is announced as a
 * refusal, and a dismiss control exists only when the screen asked for one.
 */
export function Notice({ tone = 'info', onDismiss, className, children, ...notice }: NoticeProps) {
  const { role, classes } = TONES[tone];

  return (
    <div
      role={role}
      className={cn(
        'flex items-start justify-between gap-4 rounded-field border px-4 py-3 text-body',
        classes,
        className,
      )}
      {...notice}
    >
      <p>{children}</p>
      {onDismiss ? (
        <Button variant="ghost" onClick={onDismiss} className="-my-1 shrink-0">
          Dismiss
        </Button>
      ) : null}
    </div>
  );
}
