import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { scores, videos, hymns as hymnsTable } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { AccountForms } from "./forms";

export const metadata = { title: "Minha conta" };

export default async function MyAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const myScores = await db
    .select({
      id: scores.id,
      title: scores.title,
      status: scores.status,
      reviewNotes: scores.reviewNotes,
      hymnNumber: hymnsTable.number,
      hymnTitle: hymnsTable.title,
      createdAt: scores.createdAt,
    })
    .from(scores)
    .leftJoin(hymnsTable, eq(hymnsTable.id, scores.hymnId))
    .where(eq(scores.uploadedByUserId, user.id))
    .orderBy(scores.createdAt);

  const myVideos = await db
    .select({
      id: videos.id,
      title: videos.title,
      youtubeUrl: videos.youtubeUrl,
      status: videos.status,
      reviewNotes: videos.reviewNotes,
      hymnNumber: hymnsTable.number,
      hymnTitle: hymnsTable.title,
      createdAt: videos.createdAt,
    })
    .from(videos)
    .leftJoin(hymnsTable, eq(hymnsTable.id, videos.hymnId))
    .where(eq(videos.addedByUserId, user.id))
    .orderBy(videos.createdAt);

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Minha conta</h1>

      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="text-zinc-500">Nome</div>
          <div className="col-span-2">{user.name}</div>
          <div className="text-zinc-500">E-mail</div>
          <div className="col-span-2">{user.email}</div>
          <div className="text-zinc-500">Confirmação</div>
          <div className="col-span-2">
            {user.emailVerifiedAt ? (
              <span className="text-green-700">
                Confirmado em{" "}
                {user.emailVerifiedAt.toLocaleDateString("pt-BR")}
              </span>
            ) : (
              <span className="text-amber-700">Pendente — confira seu e-mail</span>
            )}
          </div>
          <div className="text-zinc-500">Função</div>
          <div className="col-span-2">{user.role === "admin" ? "Administrador" : "Músico"}</div>
        </div>
      </section>

      <AccountForms verified={!!user.emailVerifiedAt} />

      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight">
          Minhas partituras
        </h2>
        {myScores.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            Você ainda não enviou nenhuma partitura.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {myScores.map((s) => (
              <li
                key={s.id}
                className="rounded-md border border-zinc-200 bg-white p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium">{s.title}</div>
                    <div className="text-xs text-zinc-500">
                      {s.hymnNumber != null
                        ? `Hino ${String(s.hymnNumber).padStart(3, "0")} — ${s.hymnTitle}`
                        : "Hino extra"}{" "}
                      · {new Date(s.createdAt).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                  <StatusPill status={s.status} />
                </div>
                {s.status === "rejected" && s.reviewNotes && (
                  <p className="mt-2 text-xs text-red-700 bg-red-50 border border-red-100 rounded p-2">
                    Motivo: {s.reviewNotes}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight">Meus vídeos</h2>
        {myVideos.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            Você ainda não indicou nenhum vídeo.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {myVideos.map((v) => (
              <li
                key={v.id}
                className="rounded-md border border-zinc-200 bg-white p-3 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <a
                      href={v.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-blue-700 hover:underline"
                    >
                      {v.title}
                    </a>
                    <div className="text-xs text-zinc-500">
                      {v.hymnNumber != null
                        ? `Hino ${String(v.hymnNumber).padStart(3, "0")} — ${v.hymnTitle}`
                        : "Hino extra"}{" "}
                      · {new Date(v.createdAt).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                  <StatusPill status={v.status} />
                </div>
                {v.status === "rejected" && v.reviewNotes && (
                  <p className="mt-2 text-xs text-red-700 bg-red-50 border border-red-100 rounded p-2">
                    Motivo: {v.reviewNotes}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatusPill({ status }: { status: "pending" | "approved" | "rejected" }) {
  const map = {
    pending: { label: "Pendente", cls: "bg-amber-100 text-amber-800" },
    approved: { label: "Aprovada", cls: "bg-green-100 text-green-800" },
    rejected: { label: "Rejeitada", cls: "bg-red-100 text-red-800" },
  } as const;
  const p = map[status];
  return (
    <span className={`text-xs px-2 py-0.5 rounded ${p.cls}`}>{p.label}</span>
  );
}
