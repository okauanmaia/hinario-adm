import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { scores, hymns as hymnsTable, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { PendingRow } from "./pending-row";

export const metadata = { title: "Admin — Partituras pendentes" };

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  if (user.role !== "admin") redirect("/");

  const rows = await db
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
    })
    .from(scores)
    .innerJoin(users, eq(users.id, scores.uploadedByUserId))
    .leftJoin(hymnsTable, eq(hymnsTable.id, scores.hymnId))
    .where(eq(scores.status, "pending"))
    .orderBy(desc(scores.createdAt));

  const items = rows.map((r) => ({
    ...r,
    createdAtISO: r.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">
        Partituras pendentes
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        {items.length === 0
          ? "Nada para revisar agora."
          : `${items.length} aguardando revisão.`}
      </p>

      <ul className="mt-6 grid gap-4">
        {items.map((it) => (
          <PendingRow key={it.id} item={it} />
        ))}
      </ul>
    </div>
  );
}
