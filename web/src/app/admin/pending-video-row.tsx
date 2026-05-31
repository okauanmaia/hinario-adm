"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  approveVideoAction,
  rejectVideoAction,
  deleteVideoAction,
} from "./actions";
import { Button, FormError, FormSuccess, Textarea } from "@/components/ui";

export type PendingVideoItem = {
  id: number;
  title: string;
  youtubeUrl: string;
  notes: string | null;
  adderName: string;
  adderEmail: string;
  hymnNumber: number | null;
  hymnTitle: string | null;
  createdAtISO: string;
};

export function PendingVideoRow({ item }: { item: PendingVideoItem }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [showReject, setShowReject] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  const run = (fn: () => Promise<{ error?: string; success?: string }>) => {
    setError(undefined);
    setSuccess(undefined);
    start(async () => {
      const r = await fn();
      if (r.error) setError(r.error);
      else {
        setSuccess(r.success);
        setHidden(true);
      }
    });
  };

  return (
    <li className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-zinc-500">
            {item.hymnNumber != null
              ? `Hino ${String(item.hymnNumber).padStart(3, "0")} — ${item.hymnTitle}`
              : "Hino extra"}
          </div>
          <h3 className="font-medium mt-0.5">{item.title}</h3>
          <a
            href={item.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-700 hover:underline break-all"
          >
            {item.youtubeUrl}
          </a>
          <div className="text-xs text-zinc-500 mt-1">
            {item.adderName} ({item.adderEmail}) ·{" "}
            {new Date(item.createdAtISO).toLocaleString("pt-BR")}
          </div>
          {item.notes && (
            <p className="text-sm text-zinc-700 mt-2 whitespace-pre-wrap">
              {item.notes}
            </p>
          )}
        </div>
      </div>

      <FormError>{error}</FormError>
      <FormSuccess>{success}</FormSuccess>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={pending}
          onClick={() => run(() => approveVideoAction(item.id))}
        >
          Aprovar
        </Button>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => setShowReject((s) => !s)}
        >
          Rejeitar…
        </Button>
        <Button
          variant="danger"
          disabled={pending}
          onClick={() => {
            if (confirm("Excluir permanentemente este vídeo?")) {
              run(() => deleteVideoAction(item.id));
            }
          }}
        >
          Excluir
        </Button>
        {item.hymnNumber != null && (
          <Link
            href={`/hino/${item.hymnNumber}`}
            className="ml-auto text-sm text-zinc-600 hover:text-zinc-900 self-center"
          >
            Ver hino →
          </Link>
        )}
      </div>

      {showReject && (
        <div className="mt-3 space-y-2">
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Motivo da rejeição (opcional)"
            rows={3}
            maxLength={2000}
          />
          <div className="flex justify-end">
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => run(() => rejectVideoAction(item.id, rejectReason))}
            >
              Confirmar rejeição
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
