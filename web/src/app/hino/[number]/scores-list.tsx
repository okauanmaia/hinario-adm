export type ScoreItem = {
  id: number;
  title: string;
  arrangementType: string;
  keySignature: string | null;
  notes: string | null;
  fileName: string;
  originalFilename: string;
  mimeType: string;
  status: "pending" | "approved" | "rejected";
  uploadedByUserId: number;
  uploaderName: string;
  createdAt: Date;
  createdAtISO: string;
};

const ARRANGEMENT_LABELS: Record<string, string> = {
  voz: "Voz",
  "voz-orgao": "Voz + Órgão",
  orgao: "Órgão",
  satb: "Coral SATB",
  cifra: "Cifra",
  banda: "Banda",
  instrumental: "Instrumental",
  outro: "Outro",
};

export function ScoresList({
  items,
  pending = false,
}: {
  items: ScoreItem[];
  pending?: boolean;
}) {
  return (
    <ul className="mt-3 grid gap-3">
      {items.map((s) => (
        <li
          key={s.id}
          className={
            "rounded-lg border p-4 " +
            (pending
              ? "border-amber-200 bg-amber-50"
              : "border-zinc-200 bg-white")
          }
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium">{s.title}</div>
              <div className="text-sm text-zinc-600 mt-0.5">
                {ARRANGEMENT_LABELS[s.arrangementType] ?? s.arrangementType}
                {s.keySignature ? ` · Tom: ${s.keySignature}` : ""}
              </div>
              <div className="text-xs text-zinc-500 mt-1">
                Enviada por {s.uploaderName} ·{" "}
                {new Date(s.createdAtISO).toLocaleDateString("pt-BR")}
              </div>
              {s.notes && (
                <p className="text-sm text-zinc-700 mt-2 whitespace-pre-wrap">
                  {s.notes}
                </p>
              )}
            </div>
            <div className="shrink-0 flex flex-col gap-1 items-end">
              <a
                href={`/api/score/${s.id}/file`}
                target="_blank"
                rel="noopener"
                className="text-sm text-blue-700 hover:underline"
              >
                Visualizar
              </a>
              <a
                href={`/api/score/${s.id}/file?download=1`}
                className="text-sm text-zinc-600 hover:text-zinc-900"
              >
                Baixar
              </a>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
