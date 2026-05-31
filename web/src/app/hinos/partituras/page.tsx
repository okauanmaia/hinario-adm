import Link from "next/link";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { scores, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategories, getCategoriesForScores } from "@/lib/categories";
import { CategoryBadges } from "@/components/category-badges";
import { CommunityNav } from "@/components/community-nav";
import { StandaloneScoreForm } from "./upload-form";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Partituras avulsas",
  description: "Partituras sem letra — instrumentais e arranjos soltos, enviados pela comunidade.",
};

const ARRANGEMENT_LABELS: Record<string, string> = {
  voz: "Voz",
  "voz-orgao": "Voz + Órgão",
  orgao: "Órgão",
  satb: "Coral SATB",
  cifra: "Cifra",
  outro: "Outro",
};

export default async function PartiturasPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; arr?: string }>;
}) {
  const { cat, arr } = await searchParams;
  const user = await getCurrentUser();
  const allCategories = await getAllCategories();

  const rows = await db
    .select({
      id: scores.id,
      title: scores.title,
      arrangementType: scores.arrangementType,
      keySignature: scores.keySignature,
      notes: scores.notes,
      mimeType: scores.mimeType,
      createdAt: scores.createdAt,
      uploaderName: users.name,
    })
    .from(scores)
    .innerJoin(users, eq(users.id, scores.uploadedByUserId))
    .where(
      and(eq(scores.status, "approved"), isNull(scores.hymnId), isNull(scores.extraHymnId)),
    )
    .orderBy(desc(scores.createdAt));

  const catMap = await getCategoriesForScores(rows.map((r) => r.id));

  // Filters
  let filtered = rows;
  if (cat) filtered = filtered.filter((r) => (catMap[r.id] ?? []).some((c) => c.slug === cat));
  if (arr) filtered = filtered.filter((r) => r.arrangementType === arr);

  const arrangements = Array.from(new Set(rows.map((r) => r.arrangementType)));

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <CommunityNav active="partituras" />

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Partituras avulsas</h1>
          <p className="mt-2 text-zinc-600">
            Partituras sem letra cadastrada — instrumentais, arranjos soltos e peças que não
            estão ligadas a um hino específico.
          </p>
        </div>
      </div>

      {/* Upload */}
      {user && user.emailVerifiedAt ? (
        <div className="mb-6">
          <StandaloneScoreForm categories={allCategories} />
        </div>
      ) : user ? (
        <p className="mb-6 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 inline-block">
          Confirme seu e-mail para enviar partituras.
        </p>
      ) : (
        <p className="mb-6 text-sm text-zinc-600">
          <Link href="/entrar" className="underline">Entre</Link> ou{" "}
          <Link href="/cadastro" className="underline">crie uma conta</Link> para enviar partituras.
        </p>
      )}

      <div className="mb-6 h-px bg-zinc-200" />

      {/* Filters */}
      {rows.length > 0 && (
        <div className="space-y-2 mb-6">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-zinc-400 self-center mr-1">Categoria:</span>
            <FilterChip href={`/hinos/partituras${arr ? `?arr=${arr}` : ""}`} active={!cat} label="Todas" />
            {allCategories.map((c) => (
              <FilterChip
                key={c.id}
                href={`/hinos/partituras?cat=${c.slug}${arr ? `&arr=${arr}` : ""}`}
                active={cat === c.slug}
                label={c.name}
              />
            ))}
          </div>
          {arrangements.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <span className="text-xs text-zinc-400 self-center mr-1">Arranjo:</span>
              <FilterChip href={`/hinos/partituras${cat ? `?cat=${cat}` : ""}`} active={!arr} label="Todos" />
              {arrangements.map((a) => (
                <FilterChip
                  key={a}
                  href={`/hinos/partituras?arr=${a}${cat ? `&cat=${cat}` : ""}`}
                  active={arr === a}
                  label={ARRANGEMENT_LABELS[a] ?? a}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-zinc-600 font-medium">
            {rows.length === 0 ? "Nenhuma partitura avulsa ainda" : "Nada nesta combinação de filtros"}
          </p>
          <p className="text-sm text-zinc-400 mt-1 max-w-xs">
            Envie partituras instrumentais ou arranjos que não estão ligados a um hino.
          </p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {filtered.map((s) => (
            <li key={s.id} className="rounded-lg border border-zinc-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-medium">{s.title}</div>
                  <div className="text-sm text-zinc-600 mt-0.5">
                    {ARRANGEMENT_LABELS[s.arrangementType] ?? s.arrangementType}
                    {s.keySignature ? ` · Tom: ${s.keySignature}` : ""}
                  </div>
                  <CategoryBadges categories={catMap[s.id] ?? []} className="mt-2" />
                  <div className="text-xs text-zinc-500 mt-1">
                    Enviada por {s.uploaderName} · {s.createdAt.toLocaleDateString("pt-BR")}
                  </div>
                  {s.notes && <p className="text-sm text-zinc-700 mt-2 whitespace-pre-wrap">{s.notes}</p>}
                </div>
                <div className="shrink-0 flex flex-col gap-1 items-end">
                  <a href={`/api/score/${s.id}/file`} target="_blank" rel="noopener" className="text-sm text-blue-700 hover:underline">Visualizar</a>
                  <a href={`/api/score/${s.id}/file?download=1`} className="text-sm text-zinc-600 hover:text-zinc-900">Baixar</a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterChip({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={
        "rounded-full border px-3 py-1 text-sm transition-colors " +
        (active
          ? "bg-zinc-900 text-white border-zinc-900"
          : "bg-white text-zinc-600 border-zinc-300 hover:bg-zinc-50")
      }
    >
      {label}
    </Link>
  );
}
