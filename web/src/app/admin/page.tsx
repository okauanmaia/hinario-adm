import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { scores, videos, hymns as hymnsTable, users, extraHymns } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { PendingRow } from "./pending-row";
import { PendingVideoRow } from "./pending-video-row";
import { PendingHymnRow, type PendingHymnItem } from "./pending-hymn-row";

export const metadata = { title: "Admin — Fila de aprovação" };

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  if (user.role !== "admin") redirect("/");

  // Pending scores (may be attached to an official hymn, a community hymn, or
  // nothing at all — a standalone "partitura avulsa").
  const scoreRows = await db
    .select({
      id: scores.id,
      title: scores.title,
      arrangementType: scores.arrangementType,
      keySignature: scores.keySignature,
      notes: scores.notes,
      mimeType: scores.mimeType,
      fileName: scores.fileName,
      originalFilename: scores.originalFilename,
      status: scores.status,
      createdAt: scores.createdAt,
      uploaderName: users.name,
      uploaderEmail: users.email,
      hymnNumber: hymnsTable.number,
      hymnTitle: hymnsTable.title,
      extraTitle: extraHymns.title,
      extraSlug: extraHymns.slug,
    })
    .from(scores)
    .innerJoin(users, eq(users.id, scores.uploadedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, scores.hymnId))
    .leftJoin(extraHymns, eq(extraHymns.id, scores.extraHymnId))
    .where(eq(scores.status, "pending"))
    .orderBy(desc(scores.createdAt));

  // Pending extra hymns
  const extraHymnRows = await db
    .select({
      id: extraHymns.id,
      title: extraHymns.title,
      slug: extraHymns.slug,
      lyrics: extraHymns.lyrics,
      createdAt: extraHymns.createdAt,
      creatorName: users.name,
      creatorEmail: users.email,
    })
    .from(extraHymns)
    .innerJoin(users, eq(users.id, extraHymns.createdByUserId))
    .where(eq(extraHymns.status, "pending"))
    .orderBy(desc(extraHymns.createdAt));

  // Pending videos
  const videoRows = await db
    .select({
      id: videos.id,
      title: videos.title,
      youtubeUrl: videos.youtubeUrl,
      notes: videos.notes,
      createdAt: videos.createdAt,
      adderName: users.name,
      adderEmail: users.email,
      hymnNumber: hymnsTable.number,
      hymnTitle: hymnsTable.title,
    })
    .from(videos)
    .innerJoin(users, eq(users.id, videos.addedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, videos.hymnId))
    .where(eq(videos.status, "pending"))
    .orderBy(desc(videos.createdAt));

  const scoreItems = scoreRows.map((r) => {
    let sourceLabel: string;
    let sourceHref: string | null = null;
    if (r.hymnNumber != null) {
      sourceLabel = `Hino ${String(r.hymnNumber).padStart(3, "0")} — ${r.hymnTitle}`;
      sourceHref = `/hino/${r.hymnNumber}`;
    } else if (r.extraSlug) {
      sourceLabel = `Comunidade — ${r.extraTitle}`;
      sourceHref = `/hinos/${r.extraSlug}`;
    } else {
      sourceLabel = "Partitura avulsa";
    }
    return { ...r, createdAtISO: r.createdAt.toISOString(), sourceLabel, sourceHref };
  });
  const videoItems = videoRows.map((r) => ({
    ...r,
    createdAtISO: r.createdAt.toISOString(),
  }));
  const hymnItems: PendingHymnItem[] = extraHymnRows.map((r) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    hasLyrics: r.lyrics !== null,
    creatorName: r.creatorName,
    creatorEmail: r.creatorEmail,
    createdAtISO: r.createdAt.toISOString(),
  }));

  const total = scoreItems.length + videoItems.length + hymnItems.length;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      {/* Admin nav */}
      <nav className="mb-8 flex items-center gap-4 text-sm">
        <span className="font-semibold text-zinc-900">Admin</span>
        <span className="text-zinc-300">|</span>
        <span className="text-zinc-600 font-medium">Fila de aprovação</span>
        <Link
          href="/admin/usuarios"
          className="text-zinc-500 hover:text-zinc-900"
        >
          Usuários
        </Link>
        <Link
          href="/admin/categorias"
          className="text-zinc-500 hover:text-zinc-900"
        >
          Categorias
        </Link>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight">
        Fila de aprovação
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        {total === 0
          ? "Nada para revisar agora."
          : `${total} item${total !== 1 ? "s" : ""} aguardando revisão.`}
      </p>

      {/* Hinos submetidos */}
      {hymnItems.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            Hinos da Comunidade
            <span className="text-xs font-medium bg-amber-100 text-amber-800 rounded-full px-2 py-0.5">
              {hymnItems.length}
            </span>
          </h2>
          <p className="mt-1 text-sm text-zinc-500">Hinos submetidos pela comunidade aguardando revisão.</p>
          <ul className="mt-4 grid gap-4">
            {hymnItems.map((it) => (
              <PendingHymnRow key={it.id} item={it} />
            ))}
          </ul>
        </section>
      )}

      {/* Partituras */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          Partituras
          {scoreItems.length > 0 && (
            <span className="text-xs font-medium bg-amber-100 text-amber-800 rounded-full px-2 py-0.5">
              {scoreItems.length}
            </span>
          )}
        </h2>
        {scoreItems.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Nenhuma partitura pendente.</p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {scoreItems.map((it) => (
              <PendingRow key={it.id} item={it} />
            ))}
          </ul>
        )}
      </section>

      {/* Vídeos */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
          Vídeos do YouTube
          {videoItems.length > 0 && (
            <span className="text-xs font-medium bg-amber-100 text-amber-800 rounded-full px-2 py-0.5">
              {videoItems.length}
            </span>
          )}
        </h2>
        {videoItems.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Nenhum vídeo pendente.</p>
        ) : (
          <ul className="mt-4 grid gap-4">
            {videoItems.map((it) => (
              <PendingVideoRow key={it.id} item={it} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
