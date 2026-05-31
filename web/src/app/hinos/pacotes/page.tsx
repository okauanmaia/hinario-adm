import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { packages, packageItems, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategories, getCategoriesForPackages } from "@/lib/categories";
import { CategoryBadges } from "@/components/category-badges";
import { CommunityNav } from "@/components/community-nav";
import { CreatePackageForm } from "./create-form";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pacotes de Hinos",
  description: "Repertórios e coleções de hinos organizados pela administração.",
};

export default async function PacotesPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";
  const allCategories = await getAllCategories();

  const allRows = await db
    .select({
      id: packages.id,
      title: packages.title,
      slug: packages.slug,
      description: packages.description,
      createdAt: packages.createdAt,
      creatorName: users.name,
      itemCount: sql<number>`(SELECT COUNT(*) FROM ${packageItems} WHERE ${packageItems.packageId} = ${packages.id})`,
    })
    .from(packages)
    .innerJoin(users, eq(users.id, packages.createdByUserId))
    .orderBy(desc(packages.createdAt));

  const pkgCatMap = await getCategoriesForPackages(allRows.map((r) => r.id));
  const rows = cat
    ? allRows.filter((r) => (pkgCatMap[r.id] ?? []).some((c) => c.slug === cat))
    : allRows;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <CommunityNav active="pacotes" />

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Pacotes de Hinos</h1>
          <p className="mt-2 text-zinc-600">
            Repertórios organizados pela administração — coleções ordenadas de hinos para
            celebrações e ocasiões específicas.
          </p>
        </div>
        {isAdmin && <CreatePackageForm />}
      </div>

      <div className="mb-6 h-px bg-zinc-200" />

      {/* Category filter chips */}
      {allRows.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <Link
            href="/hinos/pacotes"
            className={
              "rounded-full border px-3 py-1 text-sm transition-colors " +
              (!cat
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-50")
            }
          >
            Todos
          </Link>
          {allCategories.map((c) => (
            <Link
              key={c.id}
              href={`/hinos/pacotes?cat=${c.slug}`}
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

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
            </svg>
          </div>
          <p className="text-zinc-600 font-medium">Nenhum pacote criado ainda</p>
          <p className="text-sm text-zinc-400 mt-1 max-w-xs">
            {isAdmin
              ? "Crie um pacote para agrupar hinos da comunidade em um repertório ordenado."
              : "Em breve a administração organizará repertórios aqui."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((p) => (
            <li key={p.id}>
              <Link
                href={`/hinos/pacotes/${p.slug}`}
                className="block rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-300 hover:shadow-sm transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium group-hover:text-blue-700 transition-colors">{p.title}</span>
                  <span className="shrink-0 text-xs font-medium bg-zinc-100 text-zinc-600 rounded-full px-2 py-0.5">
                    {p.itemCount} {p.itemCount === 1 ? "hino" : "hinos"}
                  </span>
                </div>
                {p.description && (
                  <p className="mt-1 text-sm text-zinc-600 line-clamp-2">{p.description}</p>
                )}
                <CategoryBadges categories={pkgCatMap[p.id] ?? []} className="mt-2" />
                <div className="mt-2 text-xs text-zinc-400">
                  por {p.creatorName} · {p.createdAt.toLocaleDateString("pt-BR")}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
