import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  hymnCategories,
  extraHymnCategories,
  packageCategories,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { CreateCategory, CategoryRowItem, type CategoryRow } from "./manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Categorias" };

export default async function AdminCategoriasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  if (user.role !== "admin") redirect("/");

  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      usage: sql<number>`(
        (SELECT COUNT(*) FROM ${hymnCategories} WHERE ${hymnCategories.categoryId} = ${categories.id})
        + (SELECT COUNT(*) FROM ${extraHymnCategories} WHERE ${extraHymnCategories.categoryId} = ${categories.id})
        + (SELECT COUNT(*) FROM ${packageCategories} WHERE ${packageCategories.categoryId} = ${categories.id})
      )`,
    })
    .from(categories)
    .orderBy(asc(categories.id));

  const list: CategoryRow[] = rows;

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <nav className="mb-8 flex items-center gap-4 text-sm">
        <Link href="/admin" className="text-zinc-500 hover:text-zinc-900">Fila de aprovação</Link>
        <span className="text-zinc-300">|</span>
        <Link href="/admin/usuarios" className="text-zinc-500 hover:text-zinc-900">Usuários</Link>
        <span className="text-zinc-300">|</span>
        <span className="font-medium text-zinc-900">Categorias</span>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight">Categorias</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Crie, renomeie ou exclua categorias. Excluir uma categoria remove apenas a
        marcação dos hinos e pacotes — eles continuam existindo.
      </p>

      <div className="mt-6 rounded-lg border border-zinc-200 bg-zinc-50 p-4">
        <CreateCategory />
      </div>

      <ul className="mt-6 grid gap-2">
        {list.map((c) => (
          <CategoryRowItem key={c.id} cat={c} />
        ))}
      </ul>
    </div>
  );
}
