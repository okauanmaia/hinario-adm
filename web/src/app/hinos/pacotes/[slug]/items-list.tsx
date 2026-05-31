"use client";

import { useState, useTransition, useRef } from "react";
import Link from "next/link";
import { reorderItemsAction, removeItemAction, moveItemAction } from "../actions";

export type PackageItemView = {
  itemId: number;
  kind: "hymn" | "score";
  title: string;
  href: string;
  subtitle?: string | null;
};

export function PackageItemsList({
  packageId,
  items,
  isAdmin,
}: {
  packageId: number;
  items: PackageItemView[];
  isAdmin: boolean;
}) {
  const [list, setList] = useState(items);
  const [, startTransition] = useTransition();
  const dragId = useRef<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);

  function persist(next: PackageItemView[]) {
    setList(next);
    startTransition(async () => {
      await reorderItemsAction(packageId, next.map((i) => i.itemId));
    });
  }

  function onDrop(targetId: number) {
    const from = dragId.current;
    setOverId(null);
    dragId.current = null;
    if (from == null || from === targetId) return;
    const next = [...list];
    const fromIdx = next.findIndex((i) => i.itemId === from);
    const toIdx = next.findIndex((i) => i.itemId === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    persist(next);
  }

  function move(itemId: number, direction: "up" | "down") {
    const idx = list.findIndex((i) => i.itemId === itemId);
    const swap = direction === "up" ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= list.length) return;
    const next = [...list];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setList(next);
    startTransition(async () => {
      await moveItemAction(itemId, direction);
    });
  }

  function remove(itemId: number) {
    setList((cur) => cur.filter((i) => i.itemId !== itemId));
    startTransition(async () => {
      await removeItemAction(itemId);
    });
  }

  if (list.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        Este pacote ainda não tem itens.{isAdmin && " Adicione o primeiro abaixo."}
      </p>
    );
  }

  return (
    <ol className="grid gap-2">
      {list.map((it, idx) => (
        <li
          key={it.itemId}
          draggable={isAdmin}
          onDragStart={() => { dragId.current = it.itemId; }}
          onDragOver={(e) => { if (isAdmin) { e.preventDefault(); setOverId(it.itemId); } }}
          onDragLeave={() => setOverId((cur) => (cur === it.itemId ? null : cur))}
          onDrop={() => onDrop(it.itemId)}
          className={
            "flex items-center gap-3 rounded-lg border bg-white px-4 py-3 transition-colors " +
            (overId === it.itemId ? "border-blue-400 bg-blue-50 " : "border-zinc-200 ") +
            (isAdmin ? "cursor-grab active:cursor-grabbing" : "")
          }
        >
          {isAdmin && (
            <span className="shrink-0 text-zinc-300" title="Arraste para reordenar">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
                <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
                <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
              </svg>
            </span>
          )}
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-medium text-zinc-500 tabular-nums">
            {idx + 1}
          </span>
          <div className="flex-1 min-w-0">
            {it.kind === "hymn" ? (
              <Link href={it.href} className="font-medium hover:text-blue-700 transition-colors truncate block">
                {it.title}
              </Link>
            ) : (
              <a href={it.href} target="_blank" rel="noopener" className="font-medium hover:text-blue-700 transition-colors truncate block">
                {it.title}
              </a>
            )}
            <span className="text-xs text-zinc-400">
              {it.kind === "hymn" ? "Hino" : "Partitura avulsa"}
              {it.subtitle ? ` · ${it.subtitle}` : ""}
            </span>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => move(it.itemId, "up")} disabled={idx === 0} title="Mover para cima"
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30 disabled:hover:bg-transparent">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
                </svg>
              </button>
              <button onClick={() => move(it.itemId, "down")} disabled={idx === list.length - 1} title="Mover para baixo"
                className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-30 disabled:hover:bg-transparent">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>
              <button onClick={() => remove(it.itemId)} title="Remover do pacote"
                className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
