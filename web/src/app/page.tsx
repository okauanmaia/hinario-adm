import { hymns } from "@/lib/hymns";
import { HymnBrowser } from "@/components/hymn-browser";

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Hinário da Administração
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          {hymns.length} hinos disponíveis. Busque por número, título ou trecho
          da letra.
        </p>
      </div>
      <HymnBrowser hymns={hymns} />
    </div>
  );
}
