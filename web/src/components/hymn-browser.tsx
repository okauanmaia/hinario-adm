"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Hymn } from "@/lib/hymns";
import { normalize } from "@/lib/hymns";

type CategoryOption = { id: number; name: string; slug: string };

type Props = {
  hymns: Hymn[];
  categories?: CategoryOption[];
  categoryMap?: Record<number, string[]>;
  hiddenNumbers?: number[];
  isAdmin?: boolean;
};

const SNIPPET_LEN = 110;

export function HymnBrowser({
  hymns,
  categories = [],
  categoryMap = {},
  hiddenNumbers = [],
  isAdmin = false,
}: Props) {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string | null>(null);

  const hiddenSet = useMemo(() => new Set(hiddenNumbers), [hiddenNumbers]);

  // Non-admins never see hidden hymns; admins see them flagged.
  const visibleHymns = useMemo(
    () => (isAdmin ? hymns : hymns.filter((h) => !hiddenSet.has(h.number))),
    [hymns, isAdmin, hiddenSet],
  );

  // Categories that actually have at least one hymn assigned, so we don't
  // show empty filter chips.
  const usedSlugs = useMemo(() => {
    const s = new Set<string>();
    for (const slugs of Object.values(categoryMap)) for (const x of slugs) s.add(x);
    return s;
  }, [categoryMap]);

  const visibleCategories = categories.filter((c) => usedSlugs.has(c.slug));

  const results = useMemo(() => {
    const q = query.trim();

    // Base set, optionally narrowed by category
    let base = visibleHymns;
    if (activeCat) {
      base = visibleHymns.filter((h) => (categoryMap[h.number] ?? []).includes(activeCat));
    }

    if (!q) return base;

    const asNum = Number(q);
    if (Number.isInteger(asNum) && asNum > 0) {
      const exact = base.find((h) => h.number === asNum);
      if (exact) return [exact];
    }

    const needle = normalize(q);
    const titleHits: Hymn[] = [];
    const lyricsHits: Hymn[] = [];
    for (const h of base) {
      if (normalize(h.title).includes(needle)) titleHits.push(h);
      else if (normalize(h.lyrics).includes(needle)) lyricsHits.push(h);
    }
    return [...titleHits, ...lyricsHits];
  }, [query, visibleHymns, activeCat, categoryMap]);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-6 px-6 py-3 bg-zinc-50/90 backdrop-blur border-b border-zinc-200">
        <input
          type="search"
          autoFocus
          placeholder="Buscar por número, título ou letra…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        {visibleCategories.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveCat(null)}
              className={
                "rounded-full border px-2.5 py-0.5 text-xs transition-colors " +
                (!activeCat
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-100")
              }
            >
              Todas
            </button>
            {visibleCategories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCat((cur) => (cur === c.slug ? null : c.slug))}
                className={
                  "rounded-full border px-2.5 py-0.5 text-xs transition-colors " +
                  (activeCat === c.slug
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-100")
                }
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-2 text-xs text-zinc-500">
          {results.length} resultado{results.length === 1 ? "" : "s"}
        </div>
      </div>

      <ul className="mt-4 grid gap-2">
        {results.map((h) => (
          <li key={h.number}>
            <Link
              href={`/hino/${h.number}`}
              className="block rounded-lg border border-zinc-200 bg-white px-4 py-3 hover:border-zinc-400 transition-colors"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-sm font-mono text-zinc-500 tabular-nums w-12 shrink-0">
                  {String(h.number).padStart(3, "0")}
                </span>
                <span className="font-medium">{h.title}</span>
                {isAdmin && hiddenSet.has(h.number) && (
                  <span className="ml-auto shrink-0 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-medium">
                    oculto
                  </span>
                )}
              </div>
              {query.trim() && (
                <p className="mt-1 ml-15 pl-0 text-sm text-zinc-600 line-clamp-2">
                  {snippet(h.lyrics, query, SNIPPET_LEN)}
                </p>
              )}
            </Link>
          </li>
        ))}
        {results.length === 0 && (
          <li className="text-center py-12 text-zinc-500">
            {query.trim()
              ? `Nenhum hino encontrado para “${query}”.`
              : "Nenhum hino nesta categoria ainda."}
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
