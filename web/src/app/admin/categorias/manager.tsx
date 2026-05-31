"use client";

import { useActionState, useState, useTransition } from "react";
import {
  createCategoryAction,
  renameCategoryAction,
  deleteCategoryAction,
  type CategoryResult,
} from "./actions";
import { Button, Input, FormError } from "@/components/ui";

export type CategoryRow = {
  id: number;
  name: string;
  slug: string;
  usage: number;
};

export function CreateCategory() {
  const [state, formAction, pending] = useActionState<CategoryResult | undefined, FormData>(
    createCategoryAction,
    undefined,
  );
  return (
    <form action={formAction} className="flex flex-wrap items-start gap-2">
      <div className="flex-1 min-w-[200px]">
        <Input name="name" required maxLength={60} placeholder="Nome da nova categoria" />
        <FormError>{state?.error}</FormError>
        {state?.success && <p className="mt-1 text-sm text-green-700">{state.success}</p>}
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Criando…" : "+ Criar categoria"}</Button>
    </form>
  );
}

export function CategoryRowItem({ cat }: { cat: CategoryRow }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(cat.name);
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function save() {
    setMsg(null);
    startTransition(async () => {
      const r = await renameCategoryAction(cat.id, name);
      setMsg(r.success ?? r.error ?? null);
      if (r.success) setEditing(false);
    });
  }

  function del() {
    const warn =
      cat.usage > 0
        ? `A categoria "${cat.name}" está em ${cat.usage} item(ns). Excluir vai remover essa marcação deles. Continuar?`
        : `Excluir a categoria "${cat.name}"?`;
    if (!confirm(warn)) return;
    startTransition(async () => {
      await deleteCategoryAction(cat.id);
    });
  }

  return (
    <li className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-3">
      {editing ? (
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          className="flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-600"
          autoFocus
        />
      ) : (
        <div className="flex-1 min-w-0">
          <span className="font-medium">{cat.name}</span>
          <span className="ml-2 text-xs text-zinc-400">/{cat.slug}</span>
          <span className="ml-2 text-xs text-zinc-500">
            {cat.usage} {cat.usage === 1 ? "uso" : "usos"}
          </span>
          {msg && <span className="ml-2 text-xs text-green-700">{msg}</span>}
        </div>
      )}

      {editing ? (
        <>
          <button onClick={save} disabled={isPending} className="text-sm font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50">
            Salvar
          </button>
          <button onClick={() => { setEditing(false); setName(cat.name); }} className="text-sm text-zinc-500 hover:text-zinc-900">
            Cancelar
          </button>
        </>
      ) : (
        <>
          <button onClick={() => setEditing(true)} className="text-sm text-zinc-500 hover:text-zinc-900">
            Renomear
          </button>
          <button onClick={del} disabled={isPending} className="text-sm text-red-500 hover:text-red-700 disabled:opacity-50">
            Excluir
          </button>
        </>
      )}
    </li>
  );
}
