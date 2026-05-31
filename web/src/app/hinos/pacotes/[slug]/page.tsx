import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { packages, packageItems, extraHymns, scores } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategories, getCategoriesForPackage } from "@/lib/categories";
import { CategoryBadges } from "@/components/category-badges";
import { AddItemControl, PackageMetaEditor, PackageCategoryEditor } from "./editor";
import { PackageItemsList, type PackageItemView } from "./items-list";

const ARRANGEMENT_LABELS: Record<string, string> = {
  voz: "Voz",
  "voz-orgao": "Voz + Órgão",
  orgao: "Órgão",
  satb: "Coral SATB",
  cifra: "Cifra",
  outro: "Outro",
};

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rows = await db
    .select({ title: packages.title })
    .from(packages)
    .where(eq(packages.slug, slug))
    .limit(1);
  if (!rows.length) return { title: "Pacote não encontrado" };
  return { title: rows[0].title };
}

export default async function PackagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const pkgRows = await db
    .select()
    .from(packages)
    .where(eq(packages.slug, slug))
    .limit(1);
  if (!pkgRows.length) notFound();
  const pkg = pkgRows[0];

  const user = await getCurrentUser();
  const isAdmin = user?.role === "admin";

  const pkgCats = await getCategoriesForPackage(pkg.id);
  const allCategories = isAdmin ? await getAllCategories() : [];

  // Ordered items — each is either a community hymn or a standalone score.
  const rawItems = await db
    .select({
      itemId: packageItems.id,
      position: packageItems.position,
      hymnId: extraHymns.id,
      hymnTitle: extraHymns.title,
      hymnSlug: extraHymns.slug,
      hymnHidden: extraHymns.hidden,
      scoreId: scores.id,
      scoreTitle: scores.title,
      scoreArrangement: scores.arrangementType,
    })
    .from(packageItems)
    .leftJoin(extraHymns, eq(extraHymns.id, packageItems.extraHymnId))
    .leftJoin(scores, eq(scores.id, packageItems.scoreId))
    .where(eq(packageItems.packageId, pkg.id))
    .orderBy(asc(packageItems.position), asc(packageItems.id));

  const items: PackageItemView[] = rawItems
    .map((r): PackageItemView | null => {
      if (r.hymnId != null) {
        // Hidden community hymns are not surfaced to the public inside packages.
        if (r.hymnHidden && !isAdmin) return null;
        return {
          itemId: r.itemId,
          kind: "hymn",
          title: r.hymnTitle ?? "(sem título)",
          href: `/hinos/${r.hymnSlug}`,
        };
      }
      if (r.scoreId != null) {
        return {
          itemId: r.itemId,
          kind: "score",
          title: r.scoreTitle ?? "Partitura",
          href: `/api/score/${r.scoreId}/file`,
          subtitle: ARRANGEMENT_LABELS[r.scoreArrangement ?? ""] ?? r.scoreArrangement,
        };
      }
      return null;
    })
    .filter((x): x is PackageItemView => x !== null);

  // Admin picker: approved hymns + standalone scores not already in this package
  let availableHymns: { id: number; title: string }[] = [];
  let availableScores: { id: number; title: string }[] = [];
  if (isAdmin) {
    const inHymns = new Set(rawItems.filter((i) => i.hymnId != null).map((i) => i.hymnId));
    const inScores = new Set(rawItems.filter((i) => i.scoreId != null).map((i) => i.scoreId));

    const allApprovedHymns = await db
      .select({ id: extraHymns.id, title: extraHymns.title })
      .from(extraHymns)
      .where(eq(extraHymns.status, "approved"))
      .orderBy(asc(extraHymns.title));
    availableHymns = allApprovedHymns.filter((h) => !inHymns.has(h.id));

    const allApprovedScores = await db
      .select({ id: scores.id, title: scores.title })
      .from(scores)
      .where(
        and(eq(scores.status, "approved"), isNull(scores.hymnId), isNull(scores.extraHymnId)),
      )
      .orderBy(asc(scores.title));
    availableScores = allApprovedScores.filter((s) => !inScores.has(s.id));
  }

  return (
    <article className="mx-auto max-w-3xl px-6 py-10">
      <nav className="mb-4 flex items-center gap-3 text-sm">
        <Link href="/hinos/pacotes" className="text-zinc-500 hover:text-zinc-900">← Pacotes</Link>
      </nav>

      <header className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{pkg.title}</h1>
            {pkg.description && (
              <p className="mt-2 text-zinc-600 whitespace-pre-wrap">{pkg.description}</p>
            )}
            <CategoryBadges categories={pkgCats} className="mt-3" />
            <p className="mt-2 text-sm text-zinc-400">
              {items.length} {items.length === 1 ? "item" : "itens"} · criado em{" "}
              {pkg.createdAt.toLocaleDateString("pt-BR")}
            </p>
          </div>
        </div>
        {isAdmin && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-4">
              <PackageMetaEditor packageId={pkg.id} title={pkg.title} description={pkg.description} />
              <PackageCategoryEditor
                packageId={pkg.id}
                allCategories={allCategories}
                selectedIds={pkgCats.map((c) => c.id)}
              />
            </div>
          </div>
        )}
      </header>

      <PackageItemsList packageId={pkg.id} items={items} isAdmin={isAdmin} />

      {isAdmin && (
        <AddItemControl
          packageId={pkg.id}
          availableHymns={availableHymns}
          availableScores={availableScores}
        />
      )}
    </article>
  );
}
