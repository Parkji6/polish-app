import { createEmptyCard, fsrs, type Card } from "ts-fsrs";
import type { Grade, Stage } from "./types";

// Intervals are counted in days. A word you miss is repeated at the end of the
// session by the screen itself, without being rescheduled a second time.
const scheduler = fsrs({ enable_short_term: false, enable_fuzz: false });

export type Progress = {
  stage: Stage;
  /** Distinct days rated Good or better while at stage 2. */
  goodDays: number;
  lastGoodDay: string | null;
  card: Card;
};

/** Calendar day in Warsaw, as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(date);
}

export function reviveCard(raw: Card): Card {
  return {
    ...raw,
    due: new Date(raw.due),
    last_review: raw.last_review ? new Date(raw.last_review) : undefined,
  };
}

export function applyReview(previous: Progress | null, grade: Grade, now: Date): Progress {
  const current: Progress = previous ?? {
    stage: 1,
    goodDays: 0,
    lastGoodDay: null,
    card: createEmptyCard(now),
  };
  const card = scheduler.next(current.card, now, grade).card;
  let { stage, goodDays, lastGoodDay } = current;
  const today = dayKey(now);

  if (stage === 1) {
    if (grade >= 3) stage = 2;
  } else if (stage === 2) {
    if (grade === 1) {
      goodDays = 0;
      lastGoodDay = null;
    } else if (grade >= 3 && lastGoodDay !== today) {
      goodDays += 1;
      lastGoodDay = today;
      if (goodDays >= 2) stage = 3;
    }
  } else if (grade === 1) {
    stage = 2;
    goodDays = 0;
    lastGoodDay = null;
  }

  return { stage, goodDays, lastGoodDay, card };
}
