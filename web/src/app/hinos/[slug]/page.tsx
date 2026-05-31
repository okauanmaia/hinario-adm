import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { extraHymns, scores, users, videos as videosTable } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getCategoriesForExtraHymn } from "@/lib/categories";
import { CategoryBadges } from "@/components/category-badges";
import { HideToggle } from "@/components/hide-toggle";
import { LyricsView } from "@/components/lyrics-view";
import { ScoresList, type ScoreItem } from "@/app/hino/[number]/scores-list";
import { VideosList, type VideoItem } from "@/app/hino/[number]/videos-list";
import { UploadExtraForm } from "./upload-form";
import { VideoExtraForm } from "./video-form";
import { setExtraHymnHiddenAction } from "./actions";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rows = await db
    .select({ title: extraHymns.title })
    .from(extraHymns)
    .where(eq(extraHymns.slug, slug))
    .limit(1);
  if (!rows.length) return { title: "Hino não encontrado" };
  return { title: rows[0].title };
}

export default async function ExtraHymnPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const hymnRows = await db
    .select()
    .from(extraHymns)
    .where(eq(extraHymns.slug, slug))
    .limit(1);

  if (!hymnRows.length || hymnRows[0].status !== "approved") notFound();
  const hymn = hymnRows[0];

  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  // Hidden community hymns are invisible to the public; admins still reach them.
  if (hymn.hidden && !isAdmin) notFound();

  const hymnCats = await getCategoriesForExtraHymn(hymn.id);

  // ── Scores ──────────────────────────────────────────────────────────────────
  const scoreRows = await db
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
    .where(eq(scores.extraHymnId, hymn.id));

  const approved: ScoreItem[] = [];
  const myPending: ScoreItem[] = [];

  for (const r of scoreRows) {
    const item: ScoreItem = { ...r, createdAtISO: r.createdAt.toISOString() };
    if (r.status === "approved") approved.push(item);
    else if (
      r.status === "pending" &&
      user &&
      (user.id === r.uploadedByUserId || user.role === "admin")
    ) {
      myPending.push(item);
    }
  }

  // ── Videos ──────────────────────────────────────────────────────────────────
  const videoRows = await db
    .select({
      id: videosTable.id,
      title: videosTable.title,
      youtubeUrl: videosTable.youtubeUrl,
      notes: videosTable.notes,
      status: videosTable.status,
      addedByUserId: videosTable.addedByUserId,
      adderName: users.name,
      createdAt: videosTable.createdAt,
    })
    .from(videosTable)
    .innerJoin(users, eq(users.id, videosTable.addedByUserId))
    .where(eq(videosTable.extraHymnId, hymn.id));

  const approvedVideos: VideoItem[] = [];
  const myPendingVideos: VideoItem[] = [];

  for (const r of videoRows) {
    const item: VideoItem = { ...r, createdAtISO: r.createdAt.toISOString() };
    if (r.status === "approved") approvedVideos.push(item);
    else if (
      r.status === "pending" &&
      user &&
      (user.id === r.addedByUserId || user.role === "admin")
    ) {
      myPendingVideos.push(item);
    }
  }

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/hinos" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Voltar aos hinos
      </Link>

      <header className="mt-4 mb-6">
        <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
          Hinos da Comunidade
        </div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{hymn.title}</h1>
        <CategoryBadges categories={hymnCats} className="mt-3" />
        {hymn.hidden && (
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-amber-50 border border-amber-200 px-3 py-1.5 text-sm text-amber-800">
            Este hino está oculto do público.
          </p>
        )}
        {isAdmin && (
          <div className="mt-3">
            <HideToggle hidden={hymn.hidden} onToggle={setExtraHymnHiddenAction.bind(null, hymn.id)} />
          </div>
        )}
        <p className="mt-2 text-sm text-zinc-500">
          Submetido em {hymn.createdAt.toLocaleDateString("pt-BR")}
        </p>
      </header>

      {hymn.lyrics ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-6">
          <LyricsView lyrics={hymn.lyrics} />
        </section>
      ) : (
        <section className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-sm text-zinc-500 italic">
          Letra não cadastrada para este hino.
        </section>
      )}

      {/* ── Partituras ── */}
      <section className="mt-8">
        <h2 className="text-lg font-semibold tracking-tight">Partituras</h2>
        {approved.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            Nenhuma partitura disponível ainda.
            {!user && " Faça login para enviar a primeira."}
          </p>
        ) : (
          <ScoresList items={approved} />
        )}

        {myPending.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium text-amber-800">Aguardando aprovação</h3>
            <ScoresList items={myPending} pending />
          </div>
        )}

        {user ? (
          <UploadExtraForm extraHymnId={hymn.id} emailVerified={!!user.emailVerifiedAt} />
        ) : (
          <p className="mt-4 text-sm text-zinc-600">
            <Link href="/entrar" className="underline">Entre</Link>{" "}
            ou{" "}
            <Link href="/cadastro" className="underline">crie uma conta</Link>{" "}
            para enviar partituras.
          </p>
        )}
      </section>

      {/* ── Vídeos ── */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight">Vídeos</h2>
        {approvedVideos.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            Nenhum vídeo disponível ainda.
            {!user && " Faça login para indicar um vídeo."}
          </p>
        ) : (
          <VideosList items={approvedVideos} />
        )}

        {myPendingVideos.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium text-amber-800">Vídeos aguardando aprovação</h3>
            <VideosList items={myPendingVideos} pending />
          </div>
        )}

        {user && user.emailVerifiedAt && (
          <VideoExtraForm extraHymnId={hymn.id} emailVerified={!!user.emailVerifiedAt} />
        )}
        {user && !user.emailVerifiedAt && (
          <p className="mt-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3">
            Confirme seu e-mail para indicar vídeos.
          </p>
        )}
        {!user && (
          <p className="mt-4 text-sm text-zinc-600">
            <Link href="/entrar" className="underline">Entre</Link>{" "}
            ou{" "}
            <Link href="/cadastro" className="underline">crie uma conta</Link>{" "}
            para indicar vídeos.
          </p>
        )}
      </section>
    </article>
  );
}
