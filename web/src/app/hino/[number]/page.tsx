import Link from "next/link";
import { notFound } from "next/navigation";
import { getHymn, hymns } from "@/lib/hymns";
import { LyricsView } from "@/components/lyrics-view";

export function generateStaticParams() {
  return hymns.map((h) => ({ number: String(h.number) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const hymn = getHymn(Number(number));
  if (!hymn) return { title: "Hino não encontrado" };
  return {
    title: `${String(hymn.number).padStart(3, "0")} — ${hymn.title}`,
    description: hymn.lyrics.slice(0, 160),
  };
}

export default async function HymnPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const n = Number(number);
  if (!Number.isInteger(n)) notFound();
  const hymn = getHymn(n);
  if (!hymn) notFound();

  const prev = findNeighbor(n, -1);
  const next = findNeighbor(n, 1);

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/"
        className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
      >
        ← Voltar ao hinário
      </Link>

      <header className="mt-4 mb-6">
        <div className="text-sm font-mono text-zinc-500 tabular-nums">
          Hino nº {String(hymn.number).padStart(3, "0")}
        </div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {hymn.title}
        </h1>
      </header>

      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
        <LyricsView lyrics={hymn.lyrics} />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Partituras</h2>
        <p className="mt-2 text-sm text-zinc-500">
          Nenhuma partitura disponível para este hino ainda. Em breve será
          possível fazer upload.
        </p>
      </section>

      <nav className="mt-10 flex items-center justify-between text-sm">
        <div>
          {prev && (
            <Link
              href={`/hino/${prev.number}`}
              className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              ← {String(prev.number).padStart(3, "0")} {prev.title}
            </Link>
          )}
        </div>
        <div>
          {next && (
            <Link
              href={`/hino/${next.number}`}
              className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              {String(next.number).padStart(3, "0")} {next.title} →
            </Link>
          )}
        </div>
      </nav>
    </article>
  );
}

function findNeighbor(current: number, direction: 1 | -1) {
  const sorted = hymns;
  const idx = sorted.findIndex((h) => h.number === current);
  if (idx < 0) return null;
  return sorted[idx + direction] ?? null;
}
