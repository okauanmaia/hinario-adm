import Link from "next/link";

type Tab = "hinos" | "partituras" | "pacotes" | "ajuda";

const TABS: { key: Tab; href: string; label: string }[] = [
  { key: "hinos", href: "/hinos", label: "Hinos" },
  { key: "partituras", href: "/hinos/partituras", label: "Partituras avulsas" },
  { key: "pacotes", href: "/hinos/pacotes", label: "Pacotes" },
  { key: "ajuda", href: "/hinos/como-funciona", label: "Como funciona" },
];

/** Secondary navigation shared across the community (/hinos) area. */
export function CommunityNav({ active }: { active: Tab }) {
  return (
    <div className="mb-6 border-b border-zinc-200">
      <nav className="flex flex-wrap gap-1 -mb-px">
        {TABS.map((t) => {
          const isActive = t.key === active;
          return (
            <Link
              key={t.key}
              href={t.href}
              className={
                "px-3 py-2 text-sm font-medium border-b-2 transition-colors " +
                (isActive
                  ? "border-blue-600 text-blue-700"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300")
              }
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
