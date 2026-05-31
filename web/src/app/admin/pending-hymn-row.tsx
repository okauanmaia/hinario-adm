"use client";

import { useTransition, useState } from "react";
import { approveExtraHymnAction, rejectExtraHymnAction } from "./actions";

export type PendingHymnItem = {
  id: number;
  title: string;
  slug: string;
  hasLyrics: boolean;
  creatorName: string;
  creatorEmail: string;
  createdAtISO: string;
};

export function PendingHymnRow({ item }: { item: PendingHymnItem }) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);

  function approve() {
    startTransition(async () => {
      const r = await approveExtraHymnAction(item.id);
      setResult(r.success ?? r.error ?? null);
    });
  }

  function reject() {
    startTransition(async () => {
      const r = await rejectExtraHymnAction(item.id);
      setResult(r.success ?? r.error ?? null);
    });
  }

  if (result) {
    return (
      <li className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-500 italic">
        {result}
      </li>
    );
  }

  return (
    <li className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{item.title}</p>
          <p className="text-sm text-zinc-500 mt-0.5">
            {item.hasLyrics ? "Com letra" : "Sem letra"} ·{" "}
            por {item.creatorName} ({item.creatorEmail}) ·{" "}
            {new Date(item.createdAtISO).toLocaleDateString("pt-BR")}
          </p>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <button
            onClick={approve}
            disabled={isPending}
            className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            Aprovar
          </button>
          <button
            onClick={reject}
            disabled={isPending}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            Rejeitar
          </button>
        </div>
      </div>
    </li>
  );
}
