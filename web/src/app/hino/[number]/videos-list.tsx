export type VideoItem = {
  id: number;
  title: string;
  youtubeUrl: string;
  notes: string | null;
  status: string;
  addedByUserId: number;
  adderName: string;
  createdAtISO: string;
};

/** Extract video ID from a canonical https://www.youtube.com/watch?v=ID URL */
function getEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const v = u.searchParams.get("v");
    if (v) return `https://www.youtube.com/embed/${v}`;
  } catch {
    // ignore
  }
  return null;
}

export function VideosList({
  items,
  pending,
}: {
  items: VideoItem[];
  pending?: boolean;
}) {
  if (!items.length) return null;
  return (
    <ul className="mt-3 grid gap-4">
      {items.map((v) => {
        const embedUrl = getEmbedUrl(v.youtubeUrl);
        return (
          <li
            key={v.id}
            className={`rounded-xl border p-4 ${
              pending
                ? "border-amber-200 bg-amber-50"
                : "border-zinc-200 bg-white"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm">{v.title}</p>
                {v.notes && (
                  <p className="text-xs text-zinc-600 mt-0.5 whitespace-pre-wrap">
                    {v.notes}
                  </p>
                )}
                <p className="text-xs text-zinc-500 mt-1">
                  Indicado por {v.adderName} ·{" "}
                  {new Date(v.createdAtISO).toLocaleDateString("pt-BR")}
                  {pending && (
                    <span className="ml-2 text-amber-700 font-medium">
                      aguardando aprovação
                    </span>
                  )}
                </p>
              </div>
              <a
                href={v.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-xs text-blue-700 hover:underline"
              >
                Abrir no YouTube ↗
              </a>
            </div>
            {embedUrl && !pending && (
              <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg">
                <iframe
                  src={embedUrl}
                  title={v.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
