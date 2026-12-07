import { beforeAll, describe, expect, it } from "vitest";
import coreVocab from "@/content/core-vocab.json";
import { connect, type Db } from "./db";
import {
  approveAll, getSession, getStats, importLines, listItems, processBatch,
  removeItem, submitReview, updateItem, type ExtractedCard, type Extractor,
} from "./store";

const card = (line: number, polish: string, over: Partial<ExtractedCard> = {}): ExtractedCard => ({
  line, polish, english: `${polish} (en)`, pos: "noun", topic: "kids", semanticSet: null,
  examplePl: null, exampleEn: null, gender: null, aspectPartner: null, formJa: null, formTy: null,
  confident: true, note: null, ...over,
});

const now = new Date("2026-12-07T09:00:00Z");
const later = (days: number) => new Date(now.getTime() + days * 86_400_000);
const lines = (...texts: string[]) => texts.map((text) => ({ section: "s", text, flagged: false }));

describe("vocabulary store", () => {
  let db: Db;
  beforeAll(async () => {
    db = await connect("pglite:memory://");
  }, 30_000);

  it("offers eight new words from the common list on the first day", async () => {
    const queue = await getSession(db, now);
    expect(queue).toHaveLength(8);
    expect(queue.every((q) => q.stage === 0 && q.item.source === "core")).toBe(true);
    expect(queue.every((q) => q.choices.length === 4 && q.choices.includes(q.item.english))).toBe(true);
    expect((await getStats(db, now)).total).toBe(coreVocab.length);
  });

  it("stores only lines not seen before", async () => {
    const first = lines("latawiec", "Hulajnoga!", "klocki");
    first[1].flagged = true;
    expect(await importLines(db, "doc", first)).toBe(3);
    expect(await importLines(db, "doc", lines("latawiec", "hulajnoga", "klocki", "kreda"))).toBe(1);
    expect((await getStats(db, now)).pendingLines).toBe(4);
  });

  it("turns lines into cards, keeping doubtful ones aside and merging known words", async () => {
    const extract: Extractor = async () => ({
      costUsd: 0.01,
      cards: [
        card(1, "latawiec"),
        card(2, "hulajnoga"),
        card(3, "klocki", { confident: false, note: "unclear" }),
        card(4, "piłka"), // already in the common list
      ],
    });
    const result = await processBatch(db, extract);
    expect(result).toMatchObject({ lines: 4, added: 3, toCheck: 1, duplicates: 1, pending: 0 });

    const waiting = await listItems(db, { status: "check" });
    expect(waiting.items.map((i) => i.polish)).toEqual(["klocki"]);
    const [ball] = (await listItems(db, { search: "piłka" })).items.filter((i) => i.polish === "piłka");
    expect(ball.source).toBe("class");
    const [scooter] = (await listItems(db, { search: "hulajnoga" })).items;
    expect(scooter.priority).toBe(true);
  });

  it("leaves lines pending when Claude fails", async () => {
    await importLines(db, "doc", lines("bańki mydlane"));
    await expect(processBatch(db, async () => Promise.reject(new Error("down")))).rejects.toThrow("down");
    expect((await getStats(db, now)).pendingLines).toBe(1);
  });

  it("mixes class and common words and schedules reviews", async () => {
    const queue = await getSession(db, now);
    expect(queue.filter((q) => q.item.source === "class").length).toBeGreaterThan(0);

    for (const entry of queue) await submitReview(db, entry.item.id, 3, null, now);
    expect(await getSession(db, now)).toHaveLength(0);
    expect(await getStats(db, now)).toMatchObject({ due: 0, newToday: 0, learning: 8 });

    const nextWeek = await getSession(db, later(7));
    const reviews = nextWeek.filter((q) => q.stage !== 0);
    expect(reviews).toHaveLength(8);
    expect(reviews.every((q) => q.stage === 2)).toBe(true);
  });

  it("reaches the typing stage after two good days", async () => {
    const [entry] = (await getSession(db, later(7))).filter((q) => q.stage === 2);
    await submitReview(db, entry.item.id, 3, null, later(7));
    const result = await submitReview(db, entry.item.id, 3, null, later(20));
    expect(result?.stage).toBe(3);
    expect(await submitReview(db, 999_999, 3, null, now)).toBeNull();
  });

  it("edits, approves and removes words", async () => {
    const [waiting] = (await listItems(db, { status: "check" })).items;
    await updateItem(db, waiting.id, { english: "building blocks" });
    expect(await approveAll(db)).toBe(1);
    const [blocks] = (await listItems(db, { search: "building blocks" })).items;
    expect(blocks).toMatchObject({ status: "active", note: null });

    await removeItem(db, blocks.id);
    expect((await listItems(db, { search: "building blocks" })).count).toBe(0);

    const [core] = (await listItems(db, {})).items.filter((i) => i.source === "core");
    await removeItem(db, core.id);
    expect((await listItems(db, { status: "suspended" })).items.map((i) => i.id)).toContain(core.id);
  });
});
