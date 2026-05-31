"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addHymnToPackageAction,
  addScoreToPackageAction,
  updatePackageAction,
  deletePackageAction,
  setPackageCategoriesAction,
} from "../actions";
import { Button, Input, Textarea, Label } from "@/components/ui";
import type { Category } from "@/lib/categories";

type AvailableHymn = { id: number; title: string };
type AvailableScore = { id: number; title: string };

export function PackageCategoryEditor({
  packageId,
  allCategories,
  selectedIds,
}: {
  packageId: number;
  allCategories: Category[];
  selectedIds: number[];
}) {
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
      const r = await setPackageCategoriesAction(packageId, [...selected]);
      setMsg(r.success ?? r.error ?? null);
      if (r.success) setTimeout(() => setOpen(false), 1000);
    });
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-sm text-zinc-500 hover:text-zinc-900">
        Editar categorias
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
      <p className="text-xs font-medium text-zinc-500 mb-2">Categorias do pacote</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {allCategories.map((c) => (
          <label
            key={c.id}
            className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm cursor-pointer hover:bg-zinc-50 has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50 transition-colors"
          >
            <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} className="shrink-0" />
            <span>{c.name}</span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button type="button" onClick={save} disabled={isPending}>
          {isPending ? "Salvando…" : "Salvar"}
        </Button>
        <button onClick={() => setOpen(false)} className="text-sm text-zinc-500 hover:text-zinc-900">Cancelar</button>
        {msg && <span className="text-sm text-green-700">{msg}</span>}
      </div>
    </div>
  );
}

export function AddItemControl({
  packageId,
  availableHymns,
  availableScores,
}: {
  packageId: number;
  availableHymns: AvailableHymn[];
  availableScores: AvailableScore[];
}) {
  const [kind, setKind] = useState<"hymn" | "score">("hymn");
  const [selected, setSelected] = useState("");
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  const options = kind === "hymn" ? availableHymns : availableScores;

  function add() {
    const id = Number(selected);
    if (!Number.isInteger(id) || id <= 0) return;
    setMsg(null);
    startTransition(async () => {
      const r =
        kind === "hymn"
          ? await addHymnToPackageAction(packageId, id)
          : await addScoreToPackageAction(packageId, id);
      setMsg(r.success ?? r.error ?? null);
      if (r.success) setSelected("");
    });
  }

  return (
    <div className="mt-4 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 p-4">
      <Label>Adicionar ao pacote</Label>
      <div className="flex gap-2 mb-2">
        <button
          type="button"
          onClick={() => { setKind("hymn"); setSelected(""); }}
          className={
            "rounded-md px-3 py-1 text-sm border transition-colors " +
            (kind === "hymn" ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-600 border-zinc-300")
          }
        >
          Hino
        </button>
        <button
          type="button"
          onClick={() => { setKind("score"); setSelected(""); }}
          className={
            "rounded-md px-3 py-1 text-sm border transition-colors " +
            (kind === "score" ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-600 border-zinc-300")
          }
        >
          Partitura avulsa
        </button>
      </div>
      <div className="flex gap-2">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
        >
          <option value="">
            {options.length === 0
              ? kind === "hymn" ? "Nenhum hino disponível" : "Nenhuma partitura disponível"
              : kind === "hymn" ? "Selecione um hino…" : "Selecione uma partitura…"}
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.title}</option>
          ))}
        </select>
        <Button type="button" onClick={add} disabled={isPending || !selected}>
          {isPending ? "Adicionando…" : "Adicionar"}
        </Button>
      </div>
      {msg && <p className="mt-2 text-sm text-zinc-600">{msg}</p>}
    </div>
  );
}

export function PackageMetaEditor({
  packageId,
  title,
  description,
}: {
  packageId: number;
  title: string;
  description: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function save(formData: FormData) {
    setMsg(null);
    startTransition(async () => {
      const r = await updatePackageAction(packageId, formData);
      setMsg(r.success ?? r.error ?? null);
      if (r.success) setTimeout(() => setOpen(false), 800);
    });
  }

  function del() {
    if (!confirm("Remover este pacote? Os hinos não são apagados, apenas o pacote.")) return;
    startTransition(async () => {
      const r = await deletePackageAction(packageId);
      if (r.success) router.push("/hinos/pacotes");
      else setMsg(r.error ?? null);
    });
  }

  if (!open) {
    return (
      <div className="flex items-center gap-3">
        <button onClick={() => setOpen(true)} className="text-sm text-zinc-500 hover:text-zinc-900">
          Editar pacote
        </button>
        <button onClick={del} disabled={isPending} className="text-sm text-red-500 hover:text-red-700">
          Excluir
        </button>
      </div>
    );
  }

  return (
    <form action={save} className="rounded-lg border border-zinc-200 bg-white p-4 space-y-3">
      <div>
        <Label htmlFor="edit-title">Título</Label>
        <Input id="edit-title" name="title" defaultValue={title} required maxLength={200} />
      </div>
      <div>
        <Label htmlFor="edit-desc">Descrição</Label>
        <Textarea id="edit-desc" name="description" defaultValue={description ?? ""} rows={2} maxLength={2000} />
      </div>
      <div className="flex items-center gap-2 justify-end">
        {msg && <span className="text-sm text-green-700 mr-auto">{msg}</span>}
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
        <Button type="submit" disabled={isPending}>{isPending ? "Salvando…" : "Salvar"}</Button>
      </div>
    </form>
  );
}
