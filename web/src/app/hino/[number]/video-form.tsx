"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { submitVideoAction, type UploadResult } from "./actions";
import {
  Label,
  Button,
  FormError,
  FormSuccess,
  Textarea,
  Input,
} from "@/components/ui";

type Props = {
  hymnNumber: number;
  emailVerified: boolean;
};

/** Extrai o ID do YouTube da URL (mesmo formato do servidor) */
function parseYoutubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return id.length === 11 ? id : null;
    }
    if (host === "youtube.com") {
      for (const prefix of ["/embed/", "/shorts/", "/live/"]) {
        if (u.pathname.startsWith(prefix)) {
          const id = u.pathname.slice(prefix.length).split("/")[0] ?? "";
          return id.length === 11 ? id : null;
        }
      }
      const v = u.searchParams.get("v");
      return v && v.length === 11 ? v : null;
    }
  } catch { /* URL inválida */ }
  return null;
}

export function VideoForm({ hymnNumber, emailVerified }: Props) {
  const [open, setOpen] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [title, setTitle] = useState("");
  const [fetchingTitle, setFetchingTitle] = useState(false);
  const [thumbnail, setThumbnail] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const action = submitVideoAction.bind(null, hymnNumber);
  const [state, formAction, pending] = useActionState<UploadResult | undefined, FormData>(
    action,
    undefined,
  );

  // Fecha automaticamente após sucesso
  useEffect(() => {
    if (state?.success) {
      const t = setTimeout(() => {
        setOpen(false);
        setYoutubeUrl("");
        setTitle("");
        setThumbnail(null);
      }, 2500);
      return () => clearTimeout(t);
    }
  }, [state?.success]);

  // Auto-fetch título do YouTube via oEmbed quando a URL muda
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const videoId = parseYoutubeId(youtubeUrl);
    if (!videoId) {
      setThumbnail(null);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setFetchingTitle(true);
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
        );
        if (res.ok) {
          const data = await res.json() as { title: string; thumbnail_url?: string };
          setTitle(data.title ?? "");
          setThumbnail(data.thumbnail_url ?? null);
          // Foca o campo de título para o usuário poder editar se quiser
          setTimeout(() => titleRef.current?.focus(), 50);
        }
      } catch { /* falha silenciosa — usuário preenche manualmente */ }
      finally { setFetchingTitle(false); }
    }, 600);
  }, [youtubeUrl]);

  if (!emailVerified) return null;

  if (!open) {
    return (
      <div className="mt-3">
        <Button variant="secondary" onClick={() => setOpen(true)}>
          + Indicar vídeo do YouTube
        </Button>
      </div>
    );
  }

  const videoId = parseYoutubeId(youtubeUrl);

  return (
    <form
      action={formAction}
      className="mt-4 space-y-4 rounded-lg border border-zinc-200 bg-white p-5"
    >
      <h3 className="font-medium">Indicar vídeo do YouTube</h3>

      {/* URL primeiro — o título é preenchido automaticamente */}
      <div>
        <Label htmlFor="youtube_url">Link do YouTube</Label>
        <Input
          id="youtube_url"
          name="youtube_url"
          type="url"
          required
          placeholder="https://youtube.com/watch?v=... ou https://youtu.be/..."
          value={youtubeUrl}
          onChange={(e) => setYoutubeUrl(e.target.value)}
        />
        {youtubeUrl && !videoId && (
          <p className="mt-1 text-xs text-red-500">URL inválida — use um link do YouTube.</p>
        )}
      </div>

      {/* Preview do vídeo após URL válida */}
      {videoId && (
        <div className="flex items-center gap-3 rounded-md border border-zinc-200 bg-zinc-50 p-3">
          {thumbnail ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={thumbnail}
              alt="Thumbnail"
              className="h-16 w-28 rounded object-cover shrink-0"
            />
          ) : (
            <div className="h-16 w-28 rounded bg-zinc-200 animate-pulse shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            {fetchingTitle ? (
              <div className="h-4 w-48 rounded bg-zinc-200 animate-pulse" />
            ) : (
              <p className="text-sm font-medium text-zinc-800 line-clamp-2">{title || "—"}</p>
            )}
            <a
              href={`https://www.youtube.com/watch?v=${videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline mt-0.5 inline-block"
            >
              Abrir no YouTube ↗
            </a>
          </div>
        </div>
      )}

      {/* Título (preenchido automaticamente, editável) */}
      <div>
        <Label htmlFor="video-title">
          Título / descrição
          {fetchingTitle && (
            <span className="ml-2 text-xs font-normal text-zinc-400">buscando…</span>
          )}
        </Label>
        <Input
          id="video-title"
          name="title"
          required
          maxLength={200}
          placeholder="Preenchido automaticamente ao colar o link"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          ref={titleRef}
        />
      </div>

      <div>
        <Label htmlFor="video-notes">Observações (opcional)</Label>
        <Textarea id="video-notes" name="notes" rows={2} maxLength={1000} />
      </div>

      <FormError>{state?.error}</FormError>
      <FormSuccess>{state?.success}</FormSuccess>

      <div className="flex gap-2 justify-end">
        <Button
          type="button"
          variant="ghost"
          onClick={() => { setOpen(false); setYoutubeUrl(""); setTitle(""); setThumbnail(null); }}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={pending || !videoId}>
          {pending ? "Enviando…" : "Indicar para aprovação"}
        </Button>
      </div>
    </form>
  );
}
