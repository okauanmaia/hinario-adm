"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionResult } from "../actions";
import { Input, Label, Button, FormError } from "@/components/ui";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(
    loginAction,
    undefined,
  );

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight mb-6">Entrar</h1>
      <form action={formAction} className="space-y-4">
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
            autoComplete="current-password"
            required
          />
        </div>
        <FormError>{state?.error}</FormError>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Entrando…" : "Entrar"}
        </Button>
        <div className="text-sm text-zinc-600 flex justify-between pt-2">
          <Link href="/esqueci-senha" className="hover:text-zinc-900">
            Esqueci minha senha
          </Link>
          <Link href="/cadastro" className="hover:text-zinc-900">
            Criar conta
          </Link>
        </div>
      </form>
    </div>
  );
}
