import { createHash } from "node:crypto";
import type { Card } from "ts-fsrs";
import coreVocab from "@/content/core-vocab.json";
import type { Db } from "./db";
import { normaliseLine, type SourceLine } from "./lines";
import { applyReview, dayKey, reviveCard, type Progress } from "./scheduler";
import { buildChoices, MAX_REVIEWS, NEW_PER_DAY, pickNewItems } from "./session";
import type { CardContent, Grade, Item, ItemStatus, QueueEntry, Source, Stage } from "./types";

const ITEM_COLUMNS = `i.id, i.polish, i.english, i.pos, i.topic,
  i.semantic_set as "semanticSet", i.example_pl as "examplePl", i.example_en as "exampleEn",
  i.gender, i.aspect_partner as "aspectPartner", i.form_ja as "formJa", i.form_ty as "formTy",
  i.source, i.priority, i.status, i.note`;

type NewItem = CardContent & {
  source: Source;
  priority: boolean;
  status: ItemStatus;
  note: string | null;
};

/** Inserts items, skipping any whose Polish is already there. Returns the keys added. */
async function insertItems(db: Db, items: NewItem[]): Promise<Set<string>> {
  if (items.length === 0) return new Set();
  const rows = items.map((c) => ({
    polish: c.polish,
    english: c.english,
    pos: c.pos,
    topic: c.topic,
    semantic_set: c.semanticSet,
    example_pl: c.examplePl,
    example_en: c.exampleEn,
    gender: c.gender,
    aspect_partner: c.aspectPartner,
    form_ja: c.formJa,
    form_ty: c.formTy,
    source: c.source,
    priority: c.priority,
    status: c.status,
    note: c.note,
    dedupe_key: normaliseLine(c.polish),
  }));
  const columns = Object.keys(rows[0]).join(", ");
  const inserted = await db.query<{ dedupe_key: string }>(
    `insert into items (${columns})
     select ${columns} from jsonb_to_recordset($1::jsonb) as r(
       polish text, english text, pos text, topic text, semantic_set text, example_pl text,
       example_en text, gender text, aspect_partner text, form_ja text, form_ty text,
       source text, priority boolean, status text, note text, dedupe_key text)
     on conflict (dedupe_key) do nothing
     returning dedupe_key`,
    [JSON.stringify(rows)],
  );
  return new Set(inserted.map((r) => r.dedupe_key));
}

const seeded = new WeakSet<Db>();

/** Adds the common-words list. Words already present are left untouched. */
export async function seedCore(db: Db): Promise<void> {
  if (seeded.has(db)) return;
  await insertItems(
    db,
    (coreVocab as CardContent[]).map((c) => ({
      ...c,
      source: "core",
      priority: false,
      status: "active",
      note: null,
    })),
  );
  seeded.add(db);
}

type ProgressRow = {
  stage: Stage;
  good_days: number;
  last_good_day: string | null;
  card: Card;
};

async function itemsIntroducedToday(db: Db, now: Date): Promise<Item[]> {
  const since = new Date(now.getTime() - 48 * 3600_000);
  const rows = await db.query<Item & { introduced_at: Date | string }>(
    `select ${ITEM_COLUMNS}, p.introduced_at from items i
     join progress p on p.item_id = i.id where p.introduced_at >= $1`,
    [since.toISOString()],
  );
  const today = dayKey(now);
  return rows.filter((r) => dayKey(new Date(r.introduced_at)) === today);
}

export async function getSession(db: Db, now: Date): Promise<QueueEntry[]> {
  await seedCore(db);
  const due = await db.query<Item & { stage: Stage }>(
    `select ${ITEM_COLUMNS}, p.stage from items i
     join progress p on p.item_id = i.id
     where i.status = 'active' and p.due <= $1
     order by p.due, i.id limit ${MAX_REVIEWS}`,
    [now.toISOString()],
  );
  const candidates = await db.query<Item>(
    `select ${ITEM_COLUMNS} from items i
     left join progress p on p.item_id = i.id
     where i.status = 'active' and p.item_id is null`,
  );
  const fresh = pickNewItems({
    candidates,
    introducedToday: await itemsIntroducedToday(db, now),
    day: dayKey(now),
  });
  const pool = await db.query<Item>(`select ${ITEM_COLUMNS} from items i where i.status = 'active' order by i.id`);

  return [
    ...due.map(({ stage, ...item }) => ({ item, stage, choices: buildChoices(item, pool) })),
    ...fresh.map((item) => ({ item, stage: 0 as const, choices: buildChoices(item, pool) })),
  ];
}

export async function submitReview(
  db: Db,
  itemId: number,
  grade: Grade,
  answer: string | null,
  now: Date,
): Promise<Progress | null> {
  const [item] = await db.query<{ id: number }>("select id from items where id = $1", [itemId]);
  if (!item) return null;

  const [row] = await db.query<ProgressRow>(
    "select stage, good_days, last_good_day, card from progress where item_id = $1",
    [itemId],
  );
  const previous: Progress | null = row
    ? { stage: row.stage, goodDays: row.good_days, lastGoodDay: row.last_good_day, card: reviveCard(row.card) }
    : null;
  const next = applyReview(previous, grade, now);

  await db.query(
    `insert into progress (item_id, stage, good_days, last_good_day, card, due, introduced_at)
     values ($1, $2, $3, $4, $5::jsonb, $6, $7)
     on conflict (item_id) do update set stage = excluded.stage, good_days = excluded.good_days,
       last_good_day = excluded.last_good_day, card = excluded.card, due = excluded.due`,
    [itemId, next.stage, next.goodDays, next.lastGoodDay, JSON.stringify(next.card), next.card.due.toISOString(), now.toISOString()],
  );
  await db.query(
    "insert into review_log (item_id, stage, rating, answer, reviewed_at) values ($1, $2, $3, $4, $5)",
    [itemId, previous?.stage ?? 1, grade, answer, now.toISOString()],
  );
  return next;
}

export type Stats = {
  due: number;
  newToday: number;
  learning: number;
  total: number;
  toCheck: number;
  pendingLines: number;
};

export async function getStats(db: Db, now: Date): Promise<Stats> {
  await seedCore(db);
  const [row] = await db.query<{
    due: number; unseen: number; learning: number; total: number; to_check: number; pending: number;
  }>(
    `select
      (select count(*)::int from progress p join items i on i.id = p.item_id
        where i.status = 'active' and p.due <= $1) as due,
      (select count(*)::int from items i left join progress p on p.item_id = i.id
        where i.status = 'active' and p.item_id is null) as unseen,
      (select count(*)::int from progress) as learning,
      (select count(*)::int from items where status = 'active') as total,
      (select count(*)::int from items where status = 'check') as to_check,
      (select count(*)::int from source_lines where status = 'pending') as pending`,
    [now.toISOString()],
  );
  const introduced = (await itemsIntroducedToday(db, now)).length;
  return {
    due: row.due,
    newToday: Math.min(row.unseen, Math.max(0, NEW_PER_DAY - introduced)),
    learning: row.learning,
    total: row.total,
    toCheck: row.to_check,
    pendingLines: row.pending,
  };
}

export type ItemFilter = { status?: string; topic?: string; pos?: string; search?: string };

export async function listItems(db: Db, filter: ItemFilter): Promise<{ items: Item[]; count: number }> {
  await seedCore(db);
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (clause: (n: string) => string, value: unknown) => {
    params.push(value);
    where.push(clause(`$${params.length}`));
  };
  add((n) => `i.status = ${n}`, filter.status || "active");
  if (filter.topic) add((n) => `i.topic = ${n}`, filter.topic);
  if (filter.pos) add((n) => `i.pos = ${n}`, filter.pos);
  if (filter.search) add((n) => `(i.polish ilike ${n} or i.english ilike ${n})`, `%${filter.search}%`);
  const clause = where.join(" and ");

  const items = await db.query<Item>(
    `select ${ITEM_COLUMNS} from items i where ${clause} order by i.id desc limit 200`,
    params,
  );
  const [{ count }] = await db.query<{ count: number }>(
    `select count(*)::int as count from items i where ${clause}`,
    params,
  );
  return { items, count };
}

export async function updateItem(
  db: Db,
  id: number,
  changes: { polish?: string; english?: string; examplePl?: string; status?: ItemStatus },
): Promise<boolean> {
  const rows = await db.query(
    `update items set
       polish = coalesce($2, polish),
       english = coalesce($3, english),
       example_pl = coalesce($4, example_pl),
       status = coalesce($5, status),
       note = case when $5 = 'active' then null else note end
     where id = $1 returning id`,
    [id, changes.polish ?? null, changes.english ?? null, changes.examplePl ?? null, changes.status ?? null],
  );
  return rows.length > 0;
}

export async function approveAll(db: Db): Promise<number> {
  const rows = await db.query("update items set status = 'active', note = null where status = 'check' returning id");
  return rows.length;
}

/** Common words are only hidden, so the list does not add them back later. */
export async function removeItem(db: Db, id: number): Promise<void> {
  await db.query("update items set status = 'suspended' where id = $1 and source = 'core'", [id]);
  await db.query("delete from items where id = $1 and source <> 'core'", [id]);
}

const hashLine = (text: string) => createHash("sha256").update(normaliseLine(text)).digest("hex");

/** Stores the lines not seen in any earlier upload, ready to become cards. */
export async function importLines(db: Db, sourceName: string, lines: SourceLine[]): Promise<number> {
  const rows = lines.map((line, i) => ({
    hash: hashLine(line.text),
    source_name: sourceName,
    section: line.section,
    text: line.text,
    context: lines.slice(Math.max(0, i - 2), i).map((l) => l.text).join("\n") || null,
    flagged: line.flagged,
  }));
  if (rows.length === 0) return 0;
  const added = await db.query(
    `insert into source_lines (hash, source_name, section, text, context, flagged)
     select hash, source_name, section, text, context, flagged
     from jsonb_to_recordset($1::jsonb) as r(
       hash text, source_name text, section text, text text, context text, flagged boolean)
     on conflict (hash) do nothing
     returning hash`,
    [JSON.stringify(rows)],
  );
  return added.length;
}

export type PendingLine = {
  hash: string;
  section: string | null;
  text: string;
  context: string | null;
  flagged: boolean;
};

export type ExtractedCard = CardContent & { line: number; confident: boolean; note: string | null };

export type Extraction = { cards: ExtractedCard[]; costUsd: number };

export type Extractor = (lines: PendingLine[]) => Promise<Extraction>;

export const BATCH_SIZE = 25;

export type BatchResult = {
  lines: number;
  added: number;
  toCheck: number;
  duplicates: number;
  pending: number;
  costUsd: number;
};

export async function processBatch(db: Db, extract: Extractor): Promise<BatchResult> {
  await seedCore(db);
  const lines = await db.query<PendingLine>(
    `select hash, section, text, context, flagged from source_lines
     where status = 'pending' order by seq limit ${BATCH_SIZE}`,
  );
  const result: BatchResult = { lines: lines.length, added: 0, toCheck: 0, duplicates: 0, pending: 0, costUsd: 0 };

  if (lines.length > 0) {
    const { cards, costUsd } = await extract(lines);
    result.costUsd = costUsd;

    const items = new Map<string, NewItem>();
    for (const { line, confident, note, ...content } of cards) {
      if (!content.polish.trim() || !content.english.trim()) continue;
      const priority = lines[line - 1]?.flagged ?? false;
      items.set(normaliseLine(content.polish), {
        ...content,
        source: "class",
        priority,
        status: confident ? "active" : "check",
        note: confident ? null : note,
      });
    }

    const added = await insertItems(db, [...items.values()]);
    for (const [key, item] of items) {
      if (added.has(key)) {
        result.added += 1;
        if (item.status === "check") result.toCheck += 1;
      } else {
        // Already known, perhaps from the common list: it is now a class word.
        result.duplicates += 1;
        await db.query(
          `update items set priority = priority or $2,
             source = case when source = 'core' then 'class' else source end
           where dedupe_key = $1`,
          [key, item.priority],
        );
      }
    }
    await db.query(
      `update source_lines set status = 'done'
       where hash in (select jsonb_array_elements_text($1::jsonb))`,
      [JSON.stringify(lines.map((l) => l.hash))],
    );
  }

  const [{ pending }] = await db.query<{ pending: number }>(
    "select count(*)::int as pending from source_lines where status = 'pending'",
  );
  result.pending = pending;
  return result;
}
