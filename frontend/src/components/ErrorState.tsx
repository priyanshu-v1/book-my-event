import { cn } from '../lib/cn';
import { Button } from './Button';

interface ErrorStateProps {
  /** The message that reported the failure — the API's own, or the client's when none answered. */
  message: string;
  /** What asks for the content again. */
  onRetry: () => void;
  className?: string;
}

/**
 * The error state (`specs/06`, "Feedback and states").
 *
 * A screen that could not load says so instead of sitting on a skeleton that never resolves: the
 * message is the one that reported the failure, so a request that never reached the API reads in
 * the same shape as one the API refused, and the retry asks for the content again. It is announced
 * assertively, because a screen that failed is not a status update.
 */
export function ErrorState({ message, onRetry, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn('rounded-card border border-line bg-surface p-8 text-center', className)}
    >
      <p className="text-body text-ink-soft">{message}</p>
      <Button className="mt-6" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
