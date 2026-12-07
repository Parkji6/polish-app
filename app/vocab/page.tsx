"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { speak } from "@/lib/tts";
import { checkAnswer, POLISH_LETTERS, type AnswerResult } from "@/lib/vocab/check";
import { api } from "@/lib/vocab/client";
import { TOPIC_LABELS, type Grade, type QueueEntry } from "@/lib/vocab/types";
import VocabHeader from "./VocabHeader";
import WordDetails from "./WordDetails";

/** `repeats` above zero means extra practice that is not saved again. */
type Card = QueueEntry & { repeats: number };

const MAX_REPEATS = 2;

const primaryButton = "bd-mono bg-bd-ink text-bd-bg px-5 py-3 disabled:opacity-40";
const outlineButton = "bd-pill justify-center";

export default function VocabPage() {
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api<{ queue: QueueEntry[] }>("/api/vocab/session")
      .then((data) => {
        setQueue(data.queue.map((entry) => ({ ...entry, repeats: 0 })));
        setIndex(0);
        setError(null);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  const card = queue?.[index];

  /** The new word has been shown; quiz it a few cards later. */
  function introduced() {
    if (!queue || !card) return;
    const next = [...queue];
    next.splice(Math.min(index + 4, next.length), 0, { ...card, stage: 1 });
    setQueue(next);
    setIndex(index + 1);
  }

  /** Saves the result, then moves on. A missed word comes back at the end. */
  async function answered(grade: Grade, answer?: string) {
    if (!queue || !card) return;
    if (card.repeats === 0) {
      await api("/api/vocab/review", "POST", { itemId: card.item.id, grade, answer });
    }
    if (grade === 1 && card.repeats < MAX_REPEATS) {
      setQueue([...queue, { ...card, repeats: card.repeats + 1 }]);
    }
    setIndex(index + 1);
  }

  const newCount = queue?.filter((c) => c.stage === 0).length ?? 0;
  const reviewCount = (queue?.length ?? 0) - newCount;

  return (
    <main className="min-h-screen bg-bd-bg">
      <VocabHeader current="/vocab" />
      <div className="mx-auto max-w-xl px-4 py-6">
        {error && (
          <div className="bd-hard bg-bd-ember-soft p-4 mb-4 flex items-center gap-3">
            <p className="flex-1">{error}</p>
            <button className="bd-mono text-bd-ember" onClick={load}>Retry →</button>
          </div>
        )}

        {!queue && !error && <p className="bd-mono text-bd-ink2">Loading…</p>}

        {queue && !started && (
          <div className="flex flex-col gap-5">
            <h1 className="bd-display uppercase text-[52px]">Słówka.</h1>
            {queue.length === 0 ? (
              <p>Nothing to practise right now. Come back tomorrow, or upload new lesson notes.</p>
            ) : (
              <>
                <p className="text-[16px]">
                  {reviewCount} to review · {newCount} new
                </p>
                <button className={primaryButton} onClick={() => setStarted(true)}>
                  Start →
                </button>
              </>
            )}
          </div>
        )}

        {queue && started && card && (
          <>
            <p className="bd-mono text-bd-ink2 mb-3">
              {index + 1} / {queue.length} · {TOPIC_LABELS[card.item.topic]}
              {card.repeats > 0 && " · once more"}
            </p>
            <Exercise key={`${index}-${card.item.id}`} card={card} onIntroduced={introduced} onAnswered={answered} />
          </>
        )}

        {queue && started && !card && (
          <div className="flex flex-col gap-5">
            <h1 className="bd-display uppercase text-[52px]">Brawo!</h1>
            <p>Session finished.</p>
            <Link href="/" className={`${primaryButton} text-center`}>
              Now use them in a chat →
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

type ExerciseProps = {
  card: Card;
  onIntroduced: () => void;
  onAnswered: (grade: Grade, answer?: string) => Promise<void>;
};

function Exercise({ card, onIntroduced, onAnswered }: ExerciseProps) {
  const { item, stage } = card;
  const [revealed, setRevealed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hear = useCallback(() => void speak(item.polish).catch(() => {}), [item.polish]);

  // Words shown in Polish are read out as soon as they appear.
  useEffect(() => {
    if (stage <= 1) hear();
  }, [stage, hear]);

  async function save(grade: Grade, answer?: string) {
    setSaving(true);
    setSaveError(null);
    try {
      await onAnswered(grade, answer);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save.");
      setSaving(false);
    }
  }

  function check() {
    if (!typed.trim()) return;
    setResult(checkAnswer(typed, item.polish));
    hear();
  }

  function insertLetter(letter: string) {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    const end = input.value.length;
    // Editing the field directly keeps the cursor right after the new letter.
    input.setRangeText(letter, input.selectionStart ?? end, input.selectionEnd ?? end, "end");
    setTyped(input.value);
  }

  const polish = (
    <div className="flex items-start gap-3">
      <p className="bd-display text-[34px] flex-1 break-words" style={{ lineHeight: 1.1 }}>{item.polish}</p>
      <button className="bd-pill" aria-label="Hear it" onClick={hear}>🔊</button>
    </div>
  );
  const english = <p className="bd-display-md text-[26px] break-words">{item.english}</p>;

  return (
    <div className="bd-hard bg-bd-panel p-5 flex flex-col gap-4">
      {stage === 0 && (
        <>
          <span className="bd-mono text-bd-ember">New word</span>
          {polish}
          {english}
          <WordDetails item={item} />
          <button className={primaryButton} onClick={onIntroduced}>Got it →</button>
        </>
      )}

      {stage === 1 && (
        <>
          <span className="bd-mono text-bd-ember">What does it mean?</span>
          {polish}
          <div className="flex flex-col gap-2">
            {card.choices.map((choice) => {
              const isAnswer = choice === item.english;
              const tone =
                picked === null ? "bg-white"
                : isAnswer ? "bg-bd-ink text-bd-bg"
                : choice === picked ? "bg-bd-ember-soft" : "bg-white opacity-50";
              return (
                <button
                  key={choice}
                  className={`bd-hard text-left px-4 py-3 text-[15px] ${tone}`}
                  disabled={picked !== null}
                  onClick={() => setPicked(choice)}
                >
                  {choice}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <>
              <WordDetails item={item} />
              <button className={primaryButton} disabled={saving} onClick={() => save(picked === item.english ? 3 : 1, picked)}>
                Next →
              </button>
            </>
          )}
        </>
      )}

      {stage === 2 && (
        <>
          <span className="bd-mono text-bd-ember">Say it in Polish, out loud</span>
          {english}
          {!revealed ? (
            <button className={primaryButton} onClick={() => { setRevealed(true); hear(); }}>
              Show answer
            </button>
          ) : (
            <>
              {polish}
              <WordDetails item={item} />
              <p className="bd-mono text-bd-ink2">How did you do?</p>
              <div className="grid grid-cols-3 gap-2">
                <button className={outlineButton} disabled={saving} onClick={() => save(1)}>Missed</button>
                <button className={outlineButton} disabled={saving} onClick={() => save(2)}>Hard</button>
                <button className={`${outlineButton} bd-pill-on`} disabled={saving} onClick={() => save(3)}>Good</button>
              </div>
            </>
          )}
        </>
      )}

      {stage === 3 && (
        <>
          <span className="bd-mono text-bd-ember">Write it in Polish</span>
          {english}
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (result === null) check();
              else void save(result === "exact" ? 3 : result === "accents" ? 2 : 1, typed);
            }}
          >
            <input
              ref={inputRef}
              className="bd-hard bg-white px-4 py-3 text-[18px] outline-none"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              readOnly={result !== null}
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Your answer in Polish"
            />
            {result === null ? (
              <>
                <div className="grid grid-cols-9 gap-1">
                  {POLISH_LETTERS.map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      className="bd-hard bg-white h-10 text-[17px]"
                      // Keeps the cursor (and the phone keyboard) in the answer box.
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => insertLetter(letter)}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
                <button className={primaryButton} disabled={!typed.trim()}>Check</button>
              </>
            ) : (
              <>
                <p className="bd-mono">
                  {result === "exact" && "Dobrze! Correct."}
                  {result === "accents" && "Almost: watch the Polish letters."}
                  {result === "wrong" && "Not quite."}
                </p>
                {polish}
                <WordDetails item={item} />
                <button className={primaryButton} disabled={saving} autoFocus>Next →</button>
                {result === "wrong" && (
                  <button type="button" className={outlineButton} disabled={saving} onClick={() => save(3, typed)}>
                    I was right
                  </button>
                )}
              </>
            )}
          </form>
        </>
      )}

      {saveError && <p className="text-bd-ember">{saveError} Tap again to retry.</p>}
    </div>
  );
}
