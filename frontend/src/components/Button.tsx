import type { ButtonHTMLAttributes } from 'react';

import { cn } from '../lib/cn';
import { FOCUS_RING } from '../lib/focusRing';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** True while the action the button started is still running. */
  busy?: boolean;
}

/** Every variant's colours, stated once, so a screen picks a role rather than a hue. */
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-field',
  ghost: 'text-ink-soft hover:bg-field',
  destructive: 'bg-danger text-on-primary hover:opacity-90',
};

/**
 * The shared button (`specs/06`, "Shared components").
 *
 * It carries a label, presses once, and refuses a second press while it is busy — which is what
 * stops a double submit being mistaken for a second action. It is a plain `button` by default, so it
 * can only submit the form it was told to.
 */
export function Button({
  variant = 'primary',
  busy = false,
  type = 'button',
  disabled,
  className,
  children,
  ...button
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-field',
        'px-4 py-2 text-body font-medium transition-colors',
        FOCUS_RING,
        // The button has no border of its own, so the shared ring is lifted clear of the surface.
        'focus-visible:ring-offset-2 focus-visible:ring-offset-page',
        'disabled:cursor-not-allowed disabled:opacity-60',
        VARIANTS[variant],
        className,
      )}
      {...button}
    >
      {children}
    </button>
  );
}
