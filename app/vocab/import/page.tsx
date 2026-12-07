"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/vocab/client";
import { parseFile } from "@/lib/vocab/lines";
import type { BatchResult, Stats } from "@/lib/vocab/store";
import VocabHeader from "../VocabHeader";

const CHUNK = 1000;
const SAMPLE_LINES = 200;

type Totals = { lines: number; added: number; toCheck: number; duplicates: number; costUsd: number };
const NOTHING: Totals = { lines: 0, added: 0, toCheck: 0, duplicates: 0, costUsd: 0 };

export default function ImportPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [uploadSummary, setUploadSummary] = useState<string | null>(null);
  const [totals, setTotals] = useState<Totals>(NOTHING);
  const [busy, setBusy] = useState<"upload" | "process" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stopRequested = useRef(false);

  const refresh = useCallback(() => {
    api<Stats>("/api/vocab/stats")
      .then(setStats)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(refresh, [refresh]);

  async function upload(files: FileList) {
    setBusy("upload");
    setError(null);
    try {
      let read = 0;
      let added = 0;
      for (const file of Array.from(files)) {
        const lines = parseFile(file.name, await file.text());
        read += lines.length;
        for (let i = 0; i < lines.length; i += CHUNK) {
          const response = await api<{ added: number }>("/api/vocab/import", "POST", {
            sourceName: file.name,
            lines: lines.slice(i, i + CHUNK),
          });
          added += response.added;
        }
      }
      setUploadSummary(`${read} lines read, ${added} new.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(null);
      refresh();
    }
  }

  /** Works through pending lines one batch at a time, up to `limit` lines. */
  async function process(limit: number) {
    setBusy("process");
    setError(null);
    stopRequested.current = false;
    let done = 0;
    try {
      while (done < limit && !stopRequested.current) {
        const batch = await api<BatchResult>("/api/vocab/process", "POST");
        done += batch.lines;
        setTotals((t) => ({
          lines: t.lines + batch.lines,
          added: t.added + batch.added,
          toCheck: t.toCheck + batch.toCheck,
          duplicates: t.duplicates + batch.duplicates,
          costUsd: t.costUsd + batch.costUsd,
        }));
        setStats((s) => (s ? { ...s, pendingLines: batch.pending } : s));
        if (batch.pending === 0 || batch.lines === 0) break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Processing failed.");
    } finally {
      setBusy(null);
      refresh();
    }
  }

  const pending = stats?.pendingLines ?? 0;
  const estimate = totals.lines > 0 ? (totals.costUsd / totals.lines) * pending : null;

  return (
    <main className="min-h-screen bg-bd-bg">
      <VocabHeader current="/vocab/import" />
      <div className="mx-auto max-w-xl px-4 py-6 flex flex-col gap-4">
        <h1 className="bd-display uppercase text-[40px]">Lesson notes.</h1>

        {error && <p className="bd-hard bg-bd-ember-soft p-4">{error}</p>}

        <section className="bd-hard bg-bd-panel p-5 flex flex-col gap-3">
          <p className="bd-mono text-bd-ink2">1 · Choose files</p>
          <p className="text-[14px]">
            In Google Docs: File → Download → plain text or Markdown. In Google Sheets: File → Download →
            CSV, once per tab. Only lines you haven&apos;t uploaded before are added.
          </p>
          <input
            type="file"
            aria-label="Lesson files"
            className="text-[14px] file:mr-3 file:px-4 file:py-2 file:bg-bd-ink file:text-bd-bg file:cursor-pointer"
            accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
            multiple
            disabled={busy !== null}
            onChange={(event) => {
              if (event.target.files?.length) void upload(event.target.files);
              event.target.value = "";
            }}
          />
          {busy === "upload" && <p className="bd-mono text-bd-ink2">Uploading…</p>}
          {uploadSummary && <p className="bd-mono">{uploadSummary}</p>}
        </section>

        <section className="bd-hard bg-bd-panel p-5 flex flex-col gap-3">
          <p className="bd-mono text-bd-ink2">2 · Make cards</p>
          <p className="text-[14px]">
            {pending === 0
              ? "No lines waiting. Upload a file with new notes first."
              : `${pending} ${pending === 1 ? "line" : "lines"} waiting. They are sent to Claude, which fixes spelling and translations and writes the cards. Try a sample first to judge the quality and the cost.`}
          </p>
          {busy === "process" ? (
            <button className="bd-pill justify-center" onClick={() => (stopRequested.current = true)}>
              Working… stop after this batch
            </button>
          ) : pending > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                className="bd-pill bd-pill-on disabled:opacity-40"
                disabled={busy !== null}
                onClick={() => process(SAMPLE_LINES)}
              >
                Try {pending > SAMPLE_LINES ? `${SAMPLE_LINES} lines` : "a sample"}
              </button>
              <button
                className="bd-pill disabled:opacity-40"
                disabled={busy !== null}
                onClick={() => process(Number.POSITIVE_INFINITY)}
              >
                Process everything
              </button>
            </div>
          )}
          {totals.lines > 0 && (
            <div className="text-[14px] flex flex-col gap-1">
              <p>
                {totals.lines} lines → {totals.added} new cards ({totals.toCheck} to check),{" "}
                {totals.duplicates} already known.
              </p>
              <p>
                Cost so far: ${totals.costUsd.toFixed(2)}
                {estimate !== null && pending > 0 && ` · about $${estimate.toFixed(2)} more for the rest`}
              </p>
            </div>
          )}
        </section>

        {stats && stats.toCheck > 0 && (
          <Link href="/vocab/words?status=check" className="bd-pill justify-center">
            Check {stats.toCheck} doubtful {stats.toCheck === 1 ? "card" : "cards"} →
          </Link>
        )}
        <Link href="/vocab/words" className="bd-mono text-bd-ink2">See all words →</Link>
      </div>
    </main>
  );
}
