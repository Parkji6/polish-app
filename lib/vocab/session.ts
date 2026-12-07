import { TOPICS, type Item, type Topic } from "./types";

export const NEW_PER_DAY = 8;
export const MAX_REVIEWS = 60;
const MAX_PER_SET = 2;

/** The situation today's new words come from; it rotates through the four. */
export function topicOfDay(day: string): Topic {
  const dayNumber = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  return TOPICS[dayNumber % TOPICS.length];
}

type PickInput = {
  /** Words never reviewed, active only. */
  candidates: Item[];
  /** Words first reviewed today, so the daily limit holds across sessions. */
  introducedToday: Item[];
  day: string;
  limit?: number;
};

export function pickNewItems({ candidates, introducedToday, day, limit = NEW_PER_DAY }: PickInput): Item[] {
  const remaining = Math.max(0, limit - introducedToday.length);
  if (remaining === 0) return [];

  // Today's topic first, then the rest in rotation order.
  const start = TOPICS.indexOf(topicOfDay(day));
  const topicRank = (t: Topic) => (TOPICS.indexOf(t) - start + TOPICS.length) % TOPICS.length;
  const ordered = [...candidates].sort(
    (a, b) =>
      topicRank(a.topic) - topicRank(b.topic) ||
      Number(b.priority) - Number(a.priority) ||
      a.id - b.id,
  );

  const sets = new Map<string, number>();
  const countSet = (item: Item) => {
    if (item.semanticSet) sets.set(item.semanticSet, (sets.get(item.semanticSet) ?? 0) + 1);
  };
  introducedToday.forEach(countSet);

  const chosen: Item[] = [];
  const takeOne = (pool: Item[]): boolean => {
    while (pool.length > 0) {
      const item = pool.shift()!;
      if (item.semanticSet && (sets.get(item.semanticSet) ?? 0) >= MAX_PER_SET) continue;
      countSet(item);
      chosen.push(item);
      return true;
    }
    return false;
  };

  const core = ordered.filter((i) => i.source === "core");
  const mine = ordered.filter((i) => i.source !== "core");
  const coreToday = introducedToday.filter((i) => i.source === "core").length;
  let mineNext = introducedToday.length - coreToday <= coreToday;

  // Alternate class and common words; when one runs out the other fills in.
  while (chosen.length < remaining) {
    const [first, second] = mineNext ? [mine, core] : [core, mine];
    if (!takeOne(first) && !takeOne(second)) break;
    mineNext = !mineNext;
  }
  return chosen;
}

/** Four answers to choose from for the recognise step, in a stable order. */
export function buildChoices(item: Item, pool: Item[]): string[] {
  const seen = new Set([item.english.toLowerCase()]);
  const distractors: string[] = [];
  const bySimilarity = [
    ...pool.filter((p) => p.pos === item.pos),
    ...pool.filter((p) => p.pos !== item.pos),
  ];
  // Start at a different place for each word so the same options don't repeat.
  const offset = bySimilarity.length ? item.id % bySimilarity.length : 0;
  const samePos = pool.filter((p) => p.pos === item.pos).length;
  const rotated =
    samePos > 3
      ? [...bySimilarity.slice(offset % samePos, samePos), ...bySimilarity.slice(0, offset % samePos)]
      : [...bySimilarity.slice(offset), ...bySimilarity.slice(0, offset)];

  for (const other of rotated) {
    if (distractors.length === 3) break;
    const key = other.english.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(other.english);
  }
  const choices = [...distractors];
  choices.splice(item.id % (distractors.length + 1), 0, item.english);
  return choices;
}
