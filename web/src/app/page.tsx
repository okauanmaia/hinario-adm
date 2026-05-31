import { hymns } from "@/lib/hymns";
import { HymnBrowser } from "@/components/hymn-browser";
import { getAllCategories, getHymnCategoryMap } from "@/lib/categories";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { hymns as hymnsTable } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [user, categories, categoryMap, hiddenRows] = await Promise.all([
    getCurrentUser(),
    getAllCategories(),
    getHymnCategoryMap(),
    db
      .select({ number: hymnsTable.number })
      .from(hymnsTable)
      .where(eq(hymnsTable.hidden, true)),
  ]);

  const isAdmin = user?.role === "admin";
  const hiddenNumbers = hiddenRows.map((r) => r.number);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Hinário da Administração
        </h1>
        <p className="mt-2 text-zinc-600">
          {hymns.length} hinos disponíveis. Busque por número, título ou trecho
          da letra.
        </p>
      </div>
      <HymnBrowser
        hymns={hymns}
        categories={categories}
        categoryMap={categoryMap}
        hiddenNumbers={hiddenNumbers}
        isAdmin={isAdmin}
      />
    </div>
  );
}
