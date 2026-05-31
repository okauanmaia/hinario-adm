import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { extraHymns, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  getAllCategories,
  getCategoriesForExtraHymns,
} from "@/lib/categories";
import { CategoryBadges } from "@/components/category-badges";
import { CommunityNav } from "@/components/community-nav";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Hinos da Comunidade",
  description: "Hinos não pertencentes ao Hinário oficial, submetidos pela comunidade.",
};

export default async function HinosPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";
  const allCategories = await getAllCategories();

  const rows = await db
    .select({
      id: extraHymns.id,
      title: extraHymns.title,
      slug: extraHymns.slug,
      hidden: extraHymns.hidden,
      hasLyrics: sql<number>`CASE WHEN ${extraHymns.lyrics} IS NOT NULL THEN 1 ELSE 0 END`,
      createdAt: extraHymns.createdAt,
      creatorName: users.name,
    })
    .from(extraHymns)
    .innerJoin(users, eq(users.id, extraHymns.createdByUserId))
    .where(eq(extraHymns.status, "approved"))
    .orderBy(desc(extraHymns.createdAt))
    // Non-admins never see hidden hymns; admins see them flagged.
    .then((all) => (isAdmin ? all : all.filter((r) => !r.hidden)));

  const catMap = await getCategoriesForExtraHymns(rows.map((r) => r.id));

  // Apply category filter (by slug) if present
  const filtered = cat
    ? rows.filter((r) => (catMap[r.id] ?? []).some((c) => c.slug === cat))
    : rows;

  const activeCat = allCategories.find((c) => c.slug === cat);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <CommunityNav active="hinos" />

      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Hinos da Comunidade</h1>
          <p className="mt-2 text-zinc-600">
            {rows.length > 0
              ? `${rows.length} hino${rows.length !== 1 ? "s" : ""} compartilhado${rows.length !== 1 ? "s" : ""} pela comunidade.`
              : "Ainda não há hinos cadastrados. Seja o primeiro!"}
          </p>
        </div>
        {user && user.emailVerifiedAt ? (
          <Link
            href="/hinos/novo"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            + Submeter hino
          </Link>
        ) : user ? (
          <span className="shrink-0 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
            Confirme seu e-mail para submeter
          </span>
        ) : (
          <Link
            href="/entrar"
            className="shrink-0 text-sm text-zinc-600 border border-zinc-300 rounded-md px-4 py-2 hover:bg-zinc-50 transition-colors"
          >
            Entre para submeter
          </Link>
        )}
      </div>

      {/* Category filter chips */}
      {rows.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <Link
            href="/hinos"
            className={
              "rounded-full border px-3 py-1 text-sm transition-colors " +
              (!cat
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-50")
            }
          >
            Todas
          </Link>
          {allCategories.map((c) => (
            <Link
              key={c.id}
              href={`/hinos?cat=${c.slug}`}
              className={
                "rounded-full border px-3 py-1 text-sm transition-colors " +
                (cat === c.slug
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-50")
              }
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
          </div>
          <p className="text-zinc-600 font-medium">
            {activeCat
              ? `Nenhum hino na categoria "${activeCat.name}" ainda`
              : "Nenhum hino cadastrado ainda"}
          </p>
          {!activeCat && (
            <p className="text-sm text-zinc-400 mt-1 max-w-xs">
              Compartilhe hinos da tradição da Igreja que não estão no Hinário oficial.
            </p>
          )}
          {user && user.emailVerifiedAt && !activeCat && (
            <Link href="/hinos/novo" className="mt-4 text-sm text-blue-600 hover:underline">
              Submeter o primeiro hino →
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {filtered.map((h) => (
            <li key={h.id}>
              <Link
                href={`/hinos/${h.slug}`}
                className="block rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-300 hover:shadow-sm transition-all group"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium group-hover:text-blue-700 transition-colors">
                    {h.title}
                  </span>
                  {isAdmin && h.hidden && (
                    <span className="shrink-0 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-medium">
                      oculto
                    </span>
                  )}
                </div>
                <CategoryBadges categories={catMap[h.id] ?? []} className="mt-2" />
                <div className="mt-2 flex items-center gap-3 text-xs text-zinc-400">
                  <span>por {h.creatorName}</span>
                  <span>·</span>
                  <span>{h.createdAt.toLocaleDateString("pt-BR")}</span>
                  {!h.hasLyrics && (
                    <>
                      <span>·</span>
                      <span className="text-amber-600">sem letra</span>
                    </>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
