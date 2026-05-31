"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createExtraHymnAction, type CreateHymnResult } from "./actions";
import { Label, Button, FormError, FormSuccess, Input, Textarea } from "@/components/ui";
import type { Category } from "@/lib/categories";

export function NovoHinoForm({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<CreateHymnResult | undefined, FormData>(
    createExtraHymnAction,
    undefined,
  );

  // Se aprovado por admin com slug retornado, redireciona para o hino criado
  useEffect(() => {
    if (state?.slug) {
      const timer = setTimeout(() => router.push(`/hinos/${state.slug}`), 1500);
      return () => clearTimeout(timer);
    }
  }, [state?.slug, router]);

  return (
    <form action={formAction} className="mt-8 space-y-6">
      <div>
        <Label htmlFor="title">Título do hino *</Label>
        <Input id="title" name="title" required maxLength={200} placeholder="Ex.: Como é Bom Estar Aqui" />
      </div>

      <div>
        <Label>Categorias <span className="text-zinc-400 font-normal">(selecione uma ou mais)</span></Label>
        <div className="mt-1 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {categories.map((c) => (
            <label
              key={c.id}
              className="flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm cursor-pointer hover:bg-zinc-50 has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50 transition-colors"
            >
              <input type="checkbox" name="category_ids" value={c.id} className="shrink-0" />
              <span>{c.name}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="lyrics">
          Letra{" "}
          <span className="text-zinc-400 font-normal">(opcional — pode ser adicionada depois)</span>
        </Label>
        <Textarea
          id="lyrics"
          name="lyrics"
          rows={12}
          maxLength={30000}
          placeholder={"1ª Estrofe\nVerso 1\nVerso 2\n\nRefrão\nVerso do refrão..."}
          className="font-mono text-sm"
        />
        <p className="mt-1 text-xs text-zinc-400">Use linhas em branco para separar estrofes.</p>
      </div>

      <label className="flex items-start gap-2 text-sm text-zinc-700">
        <input type="checkbox" name="accept_rights" required className="mt-1" />
        <span>
          Confirmo que este hino é de domínio público, autoria própria ou que tenho
          autorização para compartilhá-lo nesta plataforma.
        </span>
      </label>

      <FormError>{state?.error}</FormError>
      <FormSuccess>{state?.success}</FormSuccess>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Submeter para aprovação"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
