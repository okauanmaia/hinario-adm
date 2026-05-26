"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Hymn } from "@/lib/hymns";
import { normalize } from "@/lib/hymns";

type Props = {
  hymns: Hymn[];
};

const SNIPPET_LEN = 110;

export function HymnBrowser({ hymns }: Props) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return hymns;

    const asNum = Number(q);
    if (Number.isInteger(asNum) && asNum > 0) {
      const exact = hymns.find((h) => h.number === asNum);
      if (exact) return [exact];
    }

    const needle = normalize(q);
    const titleHits: Hymn[] = [];
    const lyricsHits: Hymn[] = [];
    for (const h of hymns) {
      if (normalize(h.title).includes(needle)) titleHits.push(h);
      else if (normalize(h.lyrics).includes(needle)) lyricsHits.push(h);
    }
    return [...titleHits, ...lyricsHits];
  }, [query, hymns]);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-6 px-6 py-3 bg-zinc-50/90 dark:bg-zinc-950/90 backdrop-blur border-b border-zinc-200 dark:border-zinc-800">
        <input
          type="search"
          autoFocus
          placeholder="Buscar por número, título ou letra…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="mt-2 text-xs text-zinc-500">
          {results.length} resultado{results.length === 1 ? "" : "s"}
        </div>
      </div>

      <ul className="mt-4 grid gap-2">
        {results.map((h) => (
          <li key={h.number}>
            <Link
              href={`/hino/${h.number}`}
              className="block rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-sm font-mono text-zinc-500 tabular-nums w-12 shrink-0">
                  {String(h.number).padStart(3, "0")}
                </span>
                <span className="font-medium">{h.title}</span>
              </div>
              {query.trim() && (
                <p className="mt-1 ml-15 pl-0 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {snippet(h.lyrics, query, SNIPPET_LEN)}
                </p>
              )}
            </Link>
          </li>
        ))}
        {results.length === 0 && (
          <li className="text-center py-12 text-zinc-500">
            Nenhum hino encontrado para “{query}”.
          </li>
        )}
      </ul>
    </div>
  );
}

function snippet(text: string, query: string, len: number) {
  const needle = normalize(query.trim());
  if (!needle) return text.slice(0, len);
  const idx = normalize(text).indexOf(needle);
  if (idx < 0) return text.slice(0, len);
  const start = Math.max(0, idx - 30);
  const out = text.slice(start, start + len).replace(/\s+/g, " ").trim();
  return (start > 0 ? "…" : "") + out + (start + len < text.length ? "…" : "");
}
