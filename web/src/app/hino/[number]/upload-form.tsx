"use client";

import { useActionState, useState, useRef, useEffect } from "react";
import { uploadScoreAction, type UploadResult } from "./actions";
import {
  Label,
  Button,
  FormError,
  FormSuccess,
  Select,
  Textarea,
  Input,
} from "@/components/ui";

type Props = {
  hymnNumber: number;
  emailVerified: boolean;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileIcon({ mimeType }: { mimeType: string }) {
  if (mimeType === "application/pdf") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    );
  }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  );
}

export function UploadForm({ hymnNumber, emailVerified }: Props) {
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const action = uploadScoreAction.bind(null, hymnNumber);
  const [state, formAction, pending] = useActionState<UploadResult | undefined, FormData>(
    action,
    undefined,
  );

  // Fecha o form automaticamente após sucesso
  useEffect(() => {
    if (state?.success) {
      const timer = setTimeout(() => {
        setOpen(false);
        setSelectedFile(null);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [state?.success]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
  }

  function handleRemoveFile(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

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
            <option value="outro">Outro</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="key_signature">Tom (opcional)</Label>
          <Select id="key_signature" name="key_signature" defaultValue="">
            <option value="">— Não especificado —</option>
            <optgroup label="Tons maiores">
              <option value="Dó maior">Dó maior</option>
              <option value="Sol maior">Sol maior</option>
              <option value="Ré maior">Ré maior</option>
              <option value="Lá maior">Lá maior</option>
              <option value="Mi maior">Mi maior</option>
              <option value="Si maior">Si maior</option>
              <option value="Fá# maior">Fá# maior</option>
              <option value="Dó# maior">Dó# maior</option>
              <option value="Fá maior">Fá maior</option>
              <option value="Si♭ maior">Si♭ maior</option>
              <option value="Mi♭ maior">Mi♭ maior</option>
              <option value="Lá♭ maior">Lá♭ maior</option>
              <option value="Ré♭ maior">Ré♭ maior</option>
              <option value="Sol♭ maior">Sol♭ maior</option>
            </optgroup>
            <optgroup label="Tons menores">
              <option value="Lá menor">Lá menor</option>
              <option value="Mi menor">Mi menor</option>
              <option value="Si menor">Si menor</option>
              <option value="Fá# menor">Fá# menor</option>
              <option value="Dó# menor">Dó# menor</option>
              <option value="Sol# menor">Sol# menor</option>
              <option value="Ré# menor">Ré# menor</option>
              <option value="Ré menor">Ré menor</option>
              <option value="Sol menor">Sol menor</option>
              <option value="Dó menor">Dó menor</option>
              <option value="Fá menor">Fá menor</option>
              <option value="Si♭ menor">Si♭ menor</option>
              <option value="Mi♭ menor">Mi♭ menor</option>
              <option value="Lá♭ menor">Lá♭ menor</option>
            </optgroup>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Observações (opcional)</Label>
        <Textarea id="notes" name="notes" rows={3} maxLength={2000} />
      </div>

      {/* Área de upload com preview do arquivo selecionado */}
      <div>
        <Label htmlFor="file">Arquivo da partitura</Label>

        {/* Input sempre presente (necessário para o FormData) */}
        <input
          id="file"
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          required
          ref={fileInputRef}
          onChange={handleFileChange}
          className="sr-only"
        />

        {selectedFile ? (
          /* Preview do arquivo selecionado */
          <div className="mt-1 flex items-center gap-3 rounded-md border border-green-200 bg-green-50 px-4 py-3">
            <FileIcon mimeType={selectedFile.type} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-zinc-900 truncate">{selectedFile.name}</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                {formatFileSize(selectedFile.size)} · Pronto para envio
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-zinc-400 hover:text-blue-600 transition-colors shrink-0"
            >
              Trocar
            </button>
            <button
              type="button"
              onClick={handleRemoveFile}
              title="Remover arquivo"
              className="shrink-0 rounded-full p-1 text-zinc-400 hover:bg-red-50 hover:text-red-500 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          /* Zona de seleção */
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-1 flex w-full cursor-pointer items-center gap-3 rounded-md border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-600 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M12 12V4m0 0L8 8m4-4 4 4" />
            </svg>
            <span className="text-left">
              Clique para selecionar um arquivo
              <span className="block text-xs text-zinc-400">PDF (recomendado), JPG ou PNG · máx. 20 MB</span>
            </span>
          </button>
        )}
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
        <Button type="button" variant="ghost" onClick={() => { setOpen(false); setSelectedFile(null); }}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando…" : "Enviar para aprovação"}
        </Button>
      </div>
    </form>
  );
}
