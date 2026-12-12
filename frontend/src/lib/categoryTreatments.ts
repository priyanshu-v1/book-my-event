import type { EventCategory } from '../types/event';

/** Which drawing the artwork composes for a category. */
export type CategoryMotifName = 'stage' | 'podium' | 'pitch' | 'curtain';

/**
 * One category's treatment (`specs/06-frontend-app.md`, "Category treatments").
 *
 * The four fields are what makes a card recognisable at a glance without a photograph: the accent
 * the words and the artwork take, the soft tint a badge sits on, the two-stop gradient the card's
 * imagery is drawn from, and the motif the artwork composes. They are stated as whole utility
 * classes rather than colour names because Tailwind reads the source for complete class strings and
 * cannot build one from a name at runtime.
 */
export interface CategoryTreatment {
  accent: string;
  soft: string;
  gradient: string;
  motif: CategoryMotifName;
}

/**
 * The one map a category is described in, so the artwork, the card, the badge and the modal header
 * all read the same treatment. Keying it by `EventCategory` is what makes a category the API answers
 * without a treatment a compile error rather than a blank card.
 */
export const CATEGORY_TREATMENTS: Record<EventCategory, CategoryTreatment> = {
  CONCERT: {
    accent: 'text-concert',
    soft: 'bg-concert-soft',
    gradient: 'from-concert/30 to-concert/5',
    motif: 'stage',
  },
  CONFERENCE: {
    accent: 'text-conference',
    soft: 'bg-conference-soft',
    gradient: 'from-conference/30 to-conference/5',
    motif: 'podium',
  },
  SPORTS: {
    accent: 'text-sports',
    soft: 'bg-sports-soft',
    gradient: 'from-sports/30 to-sports/5',
    motif: 'pitch',
  },
  THEATRE: {
    accent: 'text-theatre',
    soft: 'bg-theatre-soft',
    gradient: 'from-theatre/30 to-theatre/5',
    motif: 'curtain',
  },
};

/**
 * The four categories in words (`specs/06-frontend-app.md`, "Category treatments").
 *
 * The API stores and answers a category in capitals (`specs/01-data-model.md`), which is not how a
 * reader reads it, so the four are written out here once and read by the card's badge and the filter
 * bar's options alike. Keying the map by the contract's own type is what makes a fifth category a
 * compile error rather than a blank word.
 */
export const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
};
