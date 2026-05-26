"use client";

import { useActionState, use } from "react";
import { applyPasswordResetAction, type ActionResult } from "../../actions";
import { Input, Label, Button, FormError } from "@/components/ui";

export default function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(
    applyPasswordResetAction,
    undefined,
  );

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight mb-2">
        Redefinir senha
      </h1>
      <p className="text-sm text-zinc-600 mb-6">
        Defina uma nova senha para sua conta.
      </p>
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <div>
          <Label htmlFor="password">Nova senha</Label>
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
          {pending ? "Salvando…" : "Salvar nova senha"}
        </Button>
      </form>
    </div>
  );
}
