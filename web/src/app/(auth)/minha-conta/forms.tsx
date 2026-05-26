"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  resendVerificationAction,
  type ActionResult,
} from "./account-actions";
import {
  Input,
  Label,
  Button,
  FormError,
  FormSuccess,
} from "@/components/ui";

export function AccountForms({ verified }: { verified: boolean }) {
  const [pwdState, pwdAction, pwdPending] = useActionState<ActionResult | undefined, FormData>(
    changePasswordAction,
    undefined,
  );
  const [verState, verAction, verPending] = useActionState<ActionResult | undefined, FormData>(
    resendVerificationAction,
    undefined,
  );

  return (
    <>
      {!verified && (
        <section className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="text-sm text-amber-900">
            Seu e-mail ainda não foi confirmado. Sem isso, você não consegue
            enviar partituras.
          </div>
          <form action={verAction} className="mt-3 space-y-2">
            <FormError>{verState?.error}</FormError>
            <FormSuccess>{verState?.success}</FormSuccess>
            <Button type="submit" variant="secondary" disabled={verPending}>
              {verPending ? "Enviando…" : "Reenviar e-mail de confirmação"}
            </Button>
          </form>
        </section>
      )}

      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="font-medium">Alterar senha</h2>
        <form action={pwdAction} className="mt-3 space-y-3">
          <div>
            <Label htmlFor="current_password">Senha atual</Label>
            <Input
              id="current_password"
              name="current_password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <div>
            <Label htmlFor="new_password">Nova senha</Label>
            <Input
              id="new_password"
              name="new_password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <p className="text-xs text-zinc-500 mt-1">Mínimo 8 caracteres.</p>
          </div>
          <FormError>{pwdState?.error}</FormError>
          <FormSuccess>{pwdState?.success}</FormSuccess>
          <div className="flex justify-end">
            <Button type="submit" disabled={pwdPending}>
              {pwdPending ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
