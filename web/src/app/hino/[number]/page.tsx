import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { hymns as hymnsTable, scores, users } from "@/db/schema";
import { getHymn, hymns as hymnsJson } from "@/lib/hymns";
import { getCurrentUser } from "@/lib/auth";
import { LyricsView } from "@/components/lyrics-view";
import { UploadForm } from "./upload-form";
import { ScoresList, type ScoreItem } from "./scores-list";

export function generateStaticParams() {
  return hymnsJson.map((h) => ({ number: String(h.number) }));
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

  const user = await getCurrentUser();

  // Load approved scores for this hymn. Pending scores: visible only to the
  // uploader and to admins.
  const hymnRow = await db
    .select({ id: hymnsTable.id })
    .from(hymnsTable)
    .where(eq(hymnsTable.number, hymn.number))
    .limit(1);

  let approved: ScoreItem[] = [];
  let myPending: ScoreItem[] = [];
  if (hymnRow.length) {
    const rows = await db
      .select({
        id: scores.id,
        title: scores.title,
        arrangementType: scores.arrangementType,
        keySignature: scores.keySignature,
        notes: scores.notes,
        fileName: scores.fileName,
        originalFilename: scores.originalFilename,
        mimeType: scores.mimeType,
        status: scores.status,
        uploadedByUserId: scores.uploadedByUserId,
        uploaderName: users.name,
        createdAt: scores.createdAt,
      })
      .from(scores)
      .innerJoin(users, eq(users.id, scores.uploadedByUserId))
      .where(eq(scores.hymnId, hymnRow[0].id));

    for (const r of rows) {
      const item: ScoreItem = {
        ...r,
        // expose actual creation date as ISO string for the client
        createdAtISO: r.createdAt.toISOString(),
      };
      if (r.status === "approved") approved.push(item);
      else if (
        r.status === "pending" &&
        user &&
        (user.id === r.uploadedByUserId || user.role === "admin")
      ) {
        myPending.push(item);
      }
    }
  }

  const prev = findNeighbor(n, -1);
  const next = findNeighbor(n, 1);

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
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

      <section className="rounded-xl border border-zinc-200 bg-white p-6">
        <LyricsView lyrics={hymn.lyrics} />
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Partituras</h2>
        {approved.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            Nenhuma partitura disponível para este hino ainda.
            {!user && " Faça login para enviar a primeira."}
          </p>
        ) : (
          <ScoresList items={approved} />
        )}

        {myPending.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium text-amber-800">
              Aguardando aprovação
            </h3>
            <ScoresList items={myPending} pending />
          </div>
        )}

        {user ? (
          <UploadForm
            hymnNumber={hymn.number}
            emailVerified={!!user.emailVerifiedAt}
          />
        ) : (
          <p className="mt-4 text-sm text-zinc-600">
            <Link href="/entrar" className="underline">
              Entre
            </Link>{" "}
            ou{" "}
            <Link href="/cadastro" className="underline">
              crie uma conta
            </Link>{" "}
            de músico para enviar partituras.
          </p>
        )}
      </section>

      <nav className="mt-10 flex items-center justify-between text-sm">
        <div>
          {prev && (
            <Link
              href={`/hino/${prev.number}`}
              className="text-zinc-600 hover:text-zinc-900"
            >
              ← {String(prev.number).padStart(3, "0")} {prev.title}
            </Link>
          )}
        </div>
        <div>
          {next && (
            <Link
              href={`/hino/${next.number}`}
              className="text-zinc-600 hover:text-zinc-900"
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
  const sorted = hymnsJson;
  const idx = sorted.findIndex((h) => h.number === current);
  if (idx < 0) return null;
  return sorted[idx + direction] ?? null;
}
