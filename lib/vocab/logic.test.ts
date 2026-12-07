import { describe, expect, it } from "vitest";
import { checkAnswer } from "./check";
import { normaliseLine, parseDocument, parseSheet } from "./lines";
import { applyReview, dayKey, type Progress } from "./scheduler";
import { buildChoices, pickNewItems, topicOfDay } from "./session";
import type { Item } from "./types";

const day = (n: number) => new Date(Date.UTC(2026, 11, n, 10));

function item(id: number, over: Partial<Item> = {}): Item {
  return {
    id, polish: `słowo${id}`, english: `word ${id}`, pos: "noun", topic: "kids",
    semanticSet: null, examplePl: null, exampleEn: null, gender: null,
    aspectPartner: null, formJa: null, formTy: null, source: "class",
    priority: false, status: "active", note: null, ...over,
  };
}

describe("checkAnswer", () => {
  it("accepts the answer regardless of case and punctuation", () => {
    expect(checkAnswer("  poproszę kawę ", "Poproszę kawę.")).toBe("exact");
  });
  it("reports answers that only miss Polish letters", () => {
    expect(checkAnswer("poprosze kawe", "poproszę kawę")).toBe("accents");
  });
  it("rejects other words and empty answers", () => {
    expect(checkAnswer("herbata", "kawa")).toBe("wrong");
    expect(checkAnswer("   ", "kawa")).toBe("wrong");
  });
  it("accepts either alternative and optional bracketed parts", () => {
    expect(checkAnswer("chodzić", "iść / chodzić")).toBe("exact");
    expect(checkAnswer("uczyć", "uczyć (się)")).toBe("exact");
    expect(checkAnswer("uczyć się", "uczyć (się)")).toBe("exact");
  });
});

describe("applyReview", () => {
  it("moves from recognise to say after one correct answer", () => {
    const p = applyReview(null, 3, day(1));
    expect(p.stage).toBe(2);
    expect(p.card.due.getTime()).toBeGreaterThan(day(1).getTime());
  });
  it("stays on recognise after a miss and is due the next day", () => {
    const p = applyReview(null, 1, day(1));
    expect(p.stage).toBe(1);
    expect(dayKey(p.card.due)).toBe("2026-12-02");
  });
  it("needs two Good ratings on different days to reach typing", () => {
    let p: Progress = applyReview(null, 3, day(1));
    p = applyReview(p, 3, day(4));
    p = applyReview(p, 3, day(4));
    expect(p.stage).toBe(2);
    p = applyReview(p, 3, day(12));
    expect(p.stage).toBe(3);
  });
  it("drops from typing back to saying after a miss", () => {
    let p = applyReview(null, 3, day(1));
    p = applyReview(p, 3, day(4));
    p = applyReview(p, 3, day(12));
    p = applyReview(p, 1, day(20));
    expect(p).toMatchObject({ stage: 2, goodDays: 0 });
  });
});

describe("pickNewItems", () => {
  const today = "2026-12-07";
  const topic = topicOfDay(today);

  it("splits new words between class and common sources", () => {
    const candidates = [
      ...Array.from({ length: 10 }, (_, i) => item(i + 1, { topic })),
      ...Array.from({ length: 10 }, (_, i) => item(i + 100, { topic, source: "core" })),
    ];
    const picked = pickNewItems({ candidates, introducedToday: [], day: today });
    expect(picked).toHaveLength(8);
    expect(picked.filter((p) => p.source === "core")).toHaveLength(4);
  });
  it("fills from the other source when one is empty", () => {
    const candidates = Array.from({ length: 10 }, (_, i) => item(i + 1, { source: "core", topic }));
    expect(pickNewItems({ candidates, introducedToday: [], day: today })).toHaveLength(8);
  });
  it("keeps the daily limit across sessions", () => {
    const candidates = Array.from({ length: 10 }, (_, i) => item(i + 1));
    const introducedToday = Array.from({ length: 6 }, (_, i) => item(i + 50));
    expect(pickNewItems({ candidates, introducedToday, day: today })).toHaveLength(2);
  });
  it("takes at most two words from the same narrow set", () => {
    const candidates = Array.from({ length: 6 }, (_, i) => item(i + 1, { semanticSet: "colour" }));
    expect(pickNewItems({ candidates, introducedToday: [], day: today })).toHaveLength(2);
  });
  it("starts with today's topic and with marked words", () => {
    const other = topic === "kids" ? "home" : "kids";
    const candidates = [item(1, { topic: other }), item(2, { topic }), item(3, { topic, priority: true })];
    expect(pickNewItems({ candidates, introducedToday: [], day: today }).map((p) => p.id)).toEqual([3, 2, 1]);
  });
  it("rotates topics from one day to the next", () => {
    const seen = new Set(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"].map(topicOfDay));
    expect(seen.size).toBe(4);
  });
});

describe("buildChoices", () => {
  it("offers the answer once among four different options", () => {
    const pool = Array.from({ length: 12 }, (_, i) => item(i + 1));
    for (const target of pool) {
      const choices = buildChoices(target, pool);
      expect(choices).toHaveLength(4);
      expect(new Set(choices).size).toBe(4);
      expect(choices.filter((c) => c === target.english)).toHaveLength(1);
    }
  });
});

describe("file parsing", () => {
  it("strips images, links, markup and table rules, and tracks sections", () => {
    const lines = parseDocument(
      [
        "# Lesson",
        "**Week one**",
        "- gdzie jest przystanek?",
        "![][image1]",
        "<https://example.com>",
        "| :-: | :-: |",
        "| do widzenia\\! | Goodbye\\! |",
        "-----",
        "[image1]: <data:image/png;base64,AAAA>",
      ].join("\n"),
    );
    expect(lines.map((l) => l.text)).toEqual(["Week one", "gdzie jest przystanek?", "do widzenia! | Goodbye!"]);
    expect(lines.every((l) => l.section === "Lesson")).toBe(true);
  });
  it("removes backslashes that were escaped twice in the export", () => {
    const lines = parseDocument("miłego dnia\\\\\\!\n\\*\\*dobranoc\\*\\*");
    expect(lines.map((l) => l.text)).toEqual(["miłego dnia!", "dobranoc"]);
  });
  it("reads sheet rows, quoted commas and the TRUE mark", () => {
    const lines = parseSheet('"tak, chętnie",Yes please,TRUE\n,,FALSE\ndo jutra,See you tomorrow,FALSE\n', "tab");
    expect(lines).toEqual([
      { section: "tab", text: "tak, chętnie | Yes please", flagged: true },
      { section: "tab", text: "do jutra | See you tomorrow", flagged: false },
    ]);
  });
  it("treats lines differing only in case or end punctuation as one", () => {
    expect(normaliseLine("Do widzenia.")).toBe(normaliseLine("do  widzenia"));
  });
});
