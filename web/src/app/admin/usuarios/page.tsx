import Link from "next/link";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { UserRow, type UserItem } from "./user-row";

export const metadata = { title: "Admin — Usuários" };

export default async function UsersAdminPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/entrar");
  if (me.role !== "admin") redirect("/");

  const rows = await db
    .select()
    .from(users)
    .orderBy(desc(users.createdAt));

  const items: UserItem[] = rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    emailVerifiedAt: u.emailVerifiedAt?.toISOString() ?? null,
    createdAtISO: u.createdAt.toISOString(),
    isSelf: u.id === me.id,
  }));

  const total = items.length;
  const admins = items.filter((u) => u.role === "admin").length;
  const suspended = items.filter((u) => u.status === "suspenso").length;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      {/* Admin nav */}
      <nav className="mb-8 flex items-center gap-4 text-sm">
        <span className="font-semibold text-zinc-900">Admin</span>
        <span className="text-zinc-300">|</span>
        <Link
          href="/admin"
          className="text-zinc-500 hover:text-zinc-900"
        >
          Fila de aprovação
        </Link>
        <span className="text-zinc-600 font-medium">Usuários</span>
        <Link
          href="/admin/categorias"
          className="text-zinc-500 hover:text-zinc-900"
        >
          Categorias
        </Link>
      </nav>

      <h1 className="text-2xl font-semibold tracking-tight">Usuários</h1>
      <p className="mt-2 text-sm text-zinc-600">
        {total} cadastrado{total !== 1 ? "s" : ""} · {admins} admin{admins !== 1 ? "s" : ""}
        {suspended > 0 && ` · ${suspended} suspenso${suspended !== 1 ? "s" : ""}`}
      </p>

      <ul className="mt-6 grid gap-3">
        {items.map((u) => (
          <UserRow key={u.id} user={u} />
        ))}
      </ul>
    </div>
  );
}
