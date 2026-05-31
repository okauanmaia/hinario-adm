import type { Category } from "@/lib/categories";

const COLORS: Record<string, string> = {
  penitencia: "bg-violet-100 text-violet-800 border-violet-200",
  ofertorio: "bg-amber-100 text-amber-800 border-amber-200",
  advento: "bg-indigo-100 text-indigo-800 border-indigo-200",
  natal: "bg-red-100 text-red-800 border-red-200",
  pascoa: "bg-yellow-100 text-yellow-800 border-yellow-200",
  marianos: "bg-sky-100 text-sky-800 border-sky-200",
  eucaristicos: "bg-rose-100 text-rose-800 border-rose-200",
  diversos: "bg-zinc-100 text-zinc-700 border-zinc-200",
};

export function CategoryBadges({
  categories,
  className = "",
}: {
  categories: Category[];
  className?: string;
}) {
  if (!categories.length) return null;
  return (
    <div className={"flex flex-wrap gap-1.5 " + className}>
      {categories.map((c) => (
        <span
          key={c.id}
          className={
            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium " +
            (COLORS[c.slug] ?? "bg-zinc-100 text-zinc-700 border-zinc-200")
          }
        >
          {c.name}
        </span>
      ))}
    </div>
  );
}
