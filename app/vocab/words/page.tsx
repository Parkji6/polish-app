"use client";

import { use, useCallback, useEffect, useState } from "react";
import { speak } from "@/lib/tts";
import { api } from "@/lib/vocab/client";
import { PARTS_OF_SPEECH, TOPIC_LABELS, TOPICS, type Item, type ItemStatus } from "@/lib/vocab/types";
import VocabHeader from "../VocabHeader";
import WordDetails from "../WordDetails";

const TABS: { status: ItemStatus; label: string }[] = [
  { status: "active", label: "Learning" },
  { status: "check", label: "To check" },
  { status: "suspended", label: "Hidden" },
];

const field = "bd-hard bg-white px-3 py-2 text-[14px] outline-none";

export default function WordsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  // The upload page links straight to the "to check" tab.
  const wanted = use(searchParams).status;
  const [status, setStatus] = useState<ItemStatus>(wanted === "check" ? "check" : "active");
  const [topic, setTopic] = useState("");
  const [pos, setPos] = useState("");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<{ items: Item[]; count: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ status, topic, pos, search });
    api<{ items: Item[]; count: number }>(`/api/vocab/items?${params}`)
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch((err: Error) => setError(err.message));
  }, [status, topic, pos, search]);

  useEffect(load, [load]);

  async function change(method: "PATCH" | "DELETE", body: object) {
    try {
      await api("/api/vocab/items", method, body);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  return (
    <main className="min-h-screen bg-bd-bg">
      <VocabHeader current="/vocab/words" />
      <div className="mx-auto max-w-xl px-4 py-6 flex flex-col gap-3">
        <h1 className="bd-display uppercase text-[40px]">Words.</h1>

        <div className="flex gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.status}
              className={`bd-pill ${status === tab.status ? "bd-pill-on" : ""}`}
              onClick={() => setStatus(tab.status)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          className={field}
          placeholder="Search Polish or English"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <select className={field} value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Topic">
            <option value="">All topics</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>{TOPIC_LABELS[t]}</option>
            ))}
          </select>
          <select className={field} value={pos} onChange={(event) => setPos(event.target.value)} aria-label="Word type">
            <option value="">All types</option>
            {PARTS_OF_SPEECH.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {error && <p className="bd-hard bg-bd-ember-soft p-4">{error}</p>}

        {data && (
          <p className="bd-mono text-bd-ink2">
            {data.count} {data.count === 1 ? "word" : "words"}
            {data.count > data.items.length && ` · showing ${data.items.length}`}
          </p>
        )}
        {status === "check" && data && data.count > 0 && (
          <button className="bd-pill justify-center" onClick={() => change("PATCH", { approveAll: true })}>
            Approve all {data.count}
          </button>
        )}

        {data?.items.map((item) => (
          <WordRow key={item.id} item={item} onChange={change} />
        ))}
      </div>
    </main>
  );
}

function WordRow({ item, onChange }: { item: Item; onChange: (method: "PATCH" | "DELETE", body: object) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ polish: "", english: "", examplePl: "" });

  function startEditing() {
    setDraft({ polish: item.polish, english: item.english, examplePl: item.examplePl ?? "" });
    setEditing(true);
  }

  async function saveDraft() {
    await onChange("PATCH", { id: item.id, ...draft });
    setEditing(false);
  }

  const button = "bd-pill";
  const small = { padding: "4px 8px" };

  return (
    <div className="bd-hard bg-bd-panel p-4 flex flex-col gap-2">
      <p className="bd-mono text-bd-ink3">
        {item.pos} · {TOPIC_LABELS[item.topic]} · {item.source === "core" ? "common word" : "from class"}
      </p>

      {editing ? (
        <>
          <input className={field} value={draft.polish} aria-label="Polish" onChange={(e) => setDraft({ ...draft, polish: e.target.value })} />
          <input className={field} value={draft.english} aria-label="English" onChange={(e) => setDraft({ ...draft, english: e.target.value })} />
          <input className={field} value={draft.examplePl} aria-label="Example in Polish" placeholder="Example in Polish" onChange={(e) => setDraft({ ...draft, examplePl: e.target.value })} />
          <div className="flex gap-2">
            <button
              className={`${button} bd-pill-on`}
              style={small}
              disabled={!draft.polish.trim() || !draft.english.trim()}
              onClick={saveDraft}
            >
              Save
            </button>
            <button className={button} style={small} onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          <p className="bd-display-md text-[22px] break-words">{item.polish}</p>
          <p className="text-[15px]">{item.english}</p>
          <WordDetails item={item} />
          {item.note && <p className="text-[13px] text-bd-ember">{item.note}</p>}
          <div className="flex flex-wrap gap-1">
            <button className={button} style={small} aria-label="Hear it" onClick={() => void speak(item.polish).catch(() => {})}>🔊</button>
            <button className={button} style={small} onClick={startEditing}>Edit</button>
            {item.status !== "active" && (
              <button className={`${button} bd-pill-on`} style={small} onClick={() => onChange("PATCH", { id: item.id, status: "active" })}>
                {item.status === "check" ? "Approve" : "Restore"}
              </button>
            )}
            {item.status !== "suspended" && (
              <button
                className={button}
                style={small}
                onClick={() => {
                  const question = item.source === "core" ? "Hide this word?" : "Delete this word?";
                  if (confirm(question)) void onChange("DELETE", { id: item.id });
                }}
              >
                Remove
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
