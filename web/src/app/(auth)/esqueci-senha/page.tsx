"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordResetAction, type ActionResult } from "../actions";
import { Input, Label, Button, FormError, FormSuccess } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(
    requestPasswordResetAction,
    undefined,
  );

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight mb-2">
        Esqueci minha senha
      </h1>
      <p className="text-sm text-zinc-600 mb-6">
        Informe o e-mail da sua conta. Enviaremos um link para redefinir a senha.
      </p>
      <form action={formAction} className="space-y-4">
        <div>
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <FormError>{state?.error}</FormError>
        <FormSuccess>{state?.success}</FormSuccess>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Enviando…" : "Enviar link"}
        </Button>
        <div className="text-sm text-zinc-600 pt-2 text-center">
          <Link href="/entrar" className="hover:text-zinc-900 underline">
            Voltar ao login
          </Link>
        </div>
      </form>
    </div>
  );
}
