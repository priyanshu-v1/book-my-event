import { Card } from './Card';
import { Skeleton } from './Skeleton';

/**
 * The card-shaped placeholder a list loads as (`specs/06-frontend-app.md`, "Feedback and states").
 *
 * It stands in for a card while the list is on its way, shaped like the one it replaces — the
 * imagery, the category line, the name, the two lines of detail, then the price and the control —
 * so the page keeps its layout instead of collapsing to a spinner. It says nothing itself: what is
 * loading is announced once by the state that holds these shapes (`LoadingState`), so the whole
 * placeholder is hidden from assistive technology. A suite asks for it by test id for the same
 * reason `Skeleton` is asked for that way — a shape has no role to be found by.
 */
export function EventCardPlaceholder() {
  return (
    <Card
      className="flex h-full flex-col overflow-hidden"
      data-testid="event-card-placeholder"
      aria-hidden="true"
    >
      <Skeleton className="h-32 shrink-0" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/5" />
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-9 w-20" />
        </div>
      </div>
    </Card>
  );
}
