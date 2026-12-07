"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/vocab/client";
import type { Stats } from "@/lib/vocab/store";

/** Home page entry to the daily word practice, with today's counts. */
export default function VocabBanner() {
  const [summary, setSummary] = useState("Daily word practice");

  useEffect(() => {
    api<Stats>("/api/vocab/stats")
      .then((s) =>
        setSummary(
          s.due + s.newToday === 0 ? "Done for today" : `${s.due} to review · ${s.newToday} new`,
        ),
      )
      .catch(() => {});
  }, []);

  return (
    <Link href="/vocab" className="bd-hard bd-card-hover bg-bd-ink text-bd-bg flex items-center gap-4 p-5">
      <div className="flex-1">
        <div className="bd-display uppercase text-[32px] md:text-[40px]">Słówka</div>
        <p className="bd-mono mt-2">{summary}</p>
      </div>
      <span className="text-[28px]">→</span>
    </Link>
  );
}
