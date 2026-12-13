"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { CORE_WORDS, WORD_GROUPS, type CoreWord } from "@/lib/coreWords";
import { loadKnownWords, setWordKnown, resetKnownWords } from "@/lib/wordProgress";
import { speak } from "@/lib/tts";

function label(w: CoreWord): string {
  return w.alt ? `${w.pl} / ${w.alt}` : w.pl;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function WordsPage() {
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [deck, setDeck] = useState<CoreWord[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  function buildDeck(knownSet: Set<string>) {
    setDeck(shuffle(CORE_WORDS.filter((w) => !knownSet.has(w.pl))));
    setRevealed(false);
  }

  useEffect(() => {
    const k = loadKnownWords();
    setKnown(k);
    buildDeck(k);
    setReady(true);
  }, []);

  const card = deck[0];
  const knownCount = useMemo(
    () => CORE_WORDS.filter((w) => known.has(w.pl)).length,
    [known],
  );

  function answer(isKnown: boolean) {
    if (!card) return;
    if (isKnown) setKnown(setWordKnown(card.pl, true));
    // "Again" sends the card to the back of the deck; "known" removes it.
    setDeck((d) => (isKnown ? d.slice(1) : [...d.slice(1), d[0]]));
    setRevealed(false);
  }

  function toggleKnown(pl: string) {
    setKnown(setWordKnown(pl, !known.has(pl)));
  }

  function handleReset() {
    if (!confirm("Zresetować postęp? / Reset progress?")) return;
    resetKnownWords();
    const empty = new Set<string>();
    setKnown(empty);
    buildDeck(empty);
  }

  return (
    <main className="min-h-screen bg-bd-bg">
      {/* Hero band */}
      <div className="border-b border-bd-rule bg-bd-bg px-4 md:px-14 pt-8 pb-7">
        <Link href="/" className="bd-mono text-bd-ink2 hover:text-bd-ink">
          ← Wróć
        </Link>
        <p className="bd-mono text-bd-ink2 mt-6">Words to remember · A2 → B1</p>
        <div className="bd-display uppercase text-[52px] md:text-[84px] mt-2 leading-none">
          SŁÓWKA.
        </div>
        <p className="bd-mono text-bd-ink2 mt-3 bd-num">
          {knownCount} / {CORE_WORDS.length} znam
        </p>
        <div className="mt-3 h-[6px] bg-bd-rule-soft max-w-[420px]">
          <div
            className="h-full bg-bd-ember"
            style={{ width: `${(knownCount / CORE_WORDS.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="px-4 md:px-14 py-[14px] md:py-[18px] flex flex-col gap-[14px] md:gap-[18px]">
        {/* Flashcard */}
        {ready && (
          <div className="bd-hard bg-bd-panel p-6 md:p-10 flex flex-col gap-5 max-w-[720px]">
            {card ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="bd-mono text-bd-ink2">
                    {WORD_GROUPS.find((g) => g.id === card.group)?.label}
                  </span>
                  <span className="bd-mono text-bd-ink3 bd-num">{deck.length} left</span>
                </div>
                <button
                  className="text-left"
                  onClick={() => setRevealed((r) => !r)}
                  aria-label="Pokaż tłumaczenie"
                >
                  <div className="bd-display text-[36px] md:text-[56px] leading-tight">
                    {label(card)}
                  </div>
                  <div className="mt-3 min-h-[56px]">
                    {revealed ? (
                      <>
                        <p className="text-[18px] text-bd-ink">{card.en}</p>
                        {card.ex && (
                          <p className="text-[14px] text-bd-ink2 mt-1 italic">{card.ex}</p>
                        )}
                      </>
                    ) : (
                      <p className="bd-mono text-bd-ink3">Tap to reveal</p>
                    )}
                  </div>
                </button>
                <div className="flex items-center gap-2 flex-wrap">
                  <button className="bd-pill" onClick={() => speak(card.pl.replace(/\s\+.*$/, ""))}>
                    🔊 HEAR
                  </button>
                  <button className="bd-pill" onClick={() => answer(false)}>
                    JESZCZE NIE
                  </button>
                  <button className="bd-pill bd-pill-on" onClick={() => answer(true)}>
                    ZNAM ✓
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="bd-display text-[32px]">WSZYSTKO ZNASZ.</div>
                <p className="text-[14px] text-bd-ink2">
                  You&apos;ve marked every word as known. Reset to practise again.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Word list by group */}
        <div className="flex flex-col">
          {WORD_GROUPS.map((g) => {
            const words = CORE_WORDS.filter((w) => w.group === g.id);
            const done = words.filter((w) => known.has(w.pl)).length;
            const open = openGroup === g.id;
            return (
              <div key={g.id} className="border-t border-bd-rule">
                <button
                  className="w-full flex items-center gap-4 py-4 text-left"
                  onClick={() => setOpenGroup(open ? null : g.id)}
                  aria-expanded={open}
                >
                  <span className="bd-mono text-bd-ink2 shrink-0 bd-num">
                    {done}/{words.length}
                  </span>
                  <span className="flex-1">
                    <span className="bd-display uppercase text-[22px] md:text-[32px] leading-none block">
                      {g.label}
                    </span>
                    <span className="bd-mono text-bd-ink3 block mt-1">{g.hint}</span>
                  </span>
                  <span className="bd-mono text-bd-ink2">{open ? "− hide" : "+ show"}</span>
                </button>
                {open && (
                  <div className="flex flex-col gap-2 pb-5">
                    {words.map((w) => (
                      <div
                        key={w.pl}
                        className="bd-hard bg-bd-panel px-4 py-3 flex items-center gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="bd-display-md text-[18px] text-bd-ink">{label(w)}</p>
                          <p className="text-[13px] text-bd-ink2">{w.en}</p>
                          {w.ex && <p className="text-[12px] text-bd-ink3 italic mt-0.5">{w.ex}</p>}
                        </div>
                        <button
                          className={`bd-pill shrink-0 ${known.has(w.pl) ? "bd-pill-on" : ""}`}
                          onClick={() => toggleKnown(w.pl)}
                        >
                          {known.has(w.pl) ? "✓ ZNAM" : "ZNAM"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="border-t border-bd-rule pt-4">
          <button className="bd-pill" onClick={handleReset}>
            RESET POSTĘPU
          </button>
        </div>
      </div>
    </main>
  );
}
