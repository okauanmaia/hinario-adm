"use client";

import { useState, useTransition } from "react";
import { setHymnCategoriesAction } from "./actions";
import type { Category } from "@/lib/categories";

type Props = {
  hymnNumber: number;
  allCategories: Category[];
  selectedIds: number[];
};

export function HymnCategoryEditor({ hymnNumber, allCategories, selectedIds }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set(selectedIds));
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function save() {
    setMsg(null);
    startTransition(async () => {
      const r = await setHymnCategoriesAction(hymnNumber, [...selected]);
      setMsg(r.success ?? r.error ?? null);
      if (r.success) setTimeout(() => setOpen(false), 1200);
    });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 border border-dashed border-zinc-300 rounded-md px-2.5 py-1 transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
        Editar categorias
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
      <p className="text-xs font-medium text-zinc-500 mb-2">Categorias (admin)</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {allCategories.map((c) => (
          <label
            key={c.id}
            className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm cursor-pointer hover:bg-zinc-50 has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50 transition-colors"
          >
            <input
              type="checkbox"
              checked={selected.has(c.id)}
              onChange={() => toggle(c.id)}
              className="shrink-0"
            />
            <span>{c.name}</span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={save}
          disabled={isPending}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isPending ? "Salvando…" : "Salvar"}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="text-sm text-zinc-500 hover:text-zinc-900"
        >
          Cancelar
        </button>
        {msg && <span className="text-sm text-green-700">{msg}</span>}
      </div>
    </div>
  );
}
