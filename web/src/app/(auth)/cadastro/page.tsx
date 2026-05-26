"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction, type ActionResult } from "../actions";
import { Input, Label, Button, FormError } from "@/components/ui";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(
    registerAction,
    undefined,
  );

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight mb-2">Criar conta</h1>
      <p className="text-sm text-zinc-600 mb-6">
        Conta de músico — necessária para subir partituras. Confirmação por e-mail
        habilita o envio.
      </p>
      <form action={formAction} className="space-y-4">
        <div>
          <Label htmlFor="name">Nome completo</Label>
          <Input id="name" name="name" type="text" autoComplete="name" required />
        </div>
        <div>
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <Label htmlFor="password">Senha</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <p className="text-xs text-zinc-500 mt-1">Mínimo 8 caracteres.</p>
        </div>
        <FormError>{state?.error}</FormError>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Criando…" : "Criar conta"}
        </Button>
        <div className="text-sm text-zinc-600 pt-2 text-center">
          Já tem conta?{" "}
          <Link href="/entrar" className="hover:text-zinc-900 underline">
            Entrar
          </Link>
        </div>
      </form>
    </div>
  );
}
