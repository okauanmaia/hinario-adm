"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { createPackageAction, type PackageResult } from "./actions";
import { Label, Button, FormError, Input, Textarea } from "@/components/ui";

export function CreatePackageForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<PackageResult | undefined, FormData>(
    createPackageAction,
    undefined,
  );

  // Redireciona ao pacote recém-criado
  if (state?.slug) {
    router.push(`/hinos/pacotes/${state.slug}`);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
      >
        + Criar pacote
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="w-full rounded-lg border border-zinc-200 bg-white p-5 space-y-4"
    >
      <h3 className="font-medium">Novo pacote</h3>
      <div>
        <Label htmlFor="title">Título *</Label>
        <Input id="title" name="title" required maxLength={200} placeholder="Ex.: Missa de Natal 2026" />
      </div>
      <div>
        <Label htmlFor="description">Descrição (opcional)</Label>
        <Textarea id="description" name="description" rows={2} maxLength={2000} placeholder="Para que serve este pacote…" />
      </div>
      <FormError>{state?.error}</FormError>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
        <Button type="submit" disabled={pending}>{pending ? "Criando…" : "Criar"}</Button>
      </div>
    </form>
  );
}
