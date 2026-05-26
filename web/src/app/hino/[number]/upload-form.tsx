"use client";

import { useActionState, useState } from "react";
import { uploadScoreAction, type UploadResult } from "./actions";
import {
  Input,
  Label,
  Button,
  FormError,
  FormSuccess,
  Select,
  Textarea,
} from "@/components/ui";

type Props = {
  hymnNumber: number;
  emailVerified: boolean;
};

export function UploadForm({ hymnNumber, emailVerified }: Props) {
  const [open, setOpen] = useState(false);
  const action = uploadScoreAction.bind(null, hymnNumber);
  const [state, formAction, pending] = useActionState<UploadResult | undefined, FormData>(
    action,
    undefined,
  );

  if (!emailVerified) {
    return (
      <p className="mt-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3">
        Confirme seu e-mail para liberar o upload de partituras. O link foi
        enviado quando você se cadastrou.
      </p>
    );
  }

  if (!open) {
    return (
      <div className="mt-3">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          + Enviar partitura para este hino
        </Button>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="mt-4 space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
    >
      <h3 className="font-medium">Nova partitura</h3>

      <div>
        <Label htmlFor="title">Título</Label>
        <Input
          id="title"
          name="title"
          required
          maxLength={200}
          placeholder="Ex.: Arranjo para coral SATB"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="arrangement_type">Tipo de arranjo</Label>
          <Select id="arrangement_type" name="arrangement_type" required defaultValue="">
            <option value="" disabled>Selecione…</option>
            <option value="voz">Voz</option>
            <option value="voz-orgao">Voz + Órgão</option>
            <option value="orgao">Órgão / Teclado</option>
            <option value="satb">Coral SATB</option>
            <option value="cifra">Cifra</option>
            <option value="banda">Banda</option>
            <option value="instrumental">Instrumental</option>
            <option value="outro">Outro</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="key_signature">Tom (opcional)</Label>
          <Input id="key_signature" name="key_signature" maxLength={20} placeholder="Ex.: Ré maior" />
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Observações (opcional)</Label>
        <Textarea id="notes" name="notes" rows={3} maxLength={2000} />
      </div>

      <div>
        <Label htmlFor="file">Arquivo (PDF, JPG ou PNG, máx. 20 MB)</Label>
        <input
          id="file"
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          required
          className="w-full text-sm"
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-zinc-700">
        <input type="checkbox" name="accept_authorship" required className="mt-1" />
        <span>
          Declaro que tenho o direito de compartilhar esta partitura
          (autoria própria, domínio público ou autorização do autor) e
          concordo com a sua publicação no Banco de Partituras.
        </span>
      </label>

      <FormError>{state?.error}</FormError>
      <FormSuccess>{state?.success}</FormSuccess>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Enviar para aprovação"}
        </Button>
      </div>
    </form>
  );
}
