import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getAllCategories } from "@/lib/categories";
import { NovoHinoForm } from "./form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Submeter novo hino" };

export default async function NovoHinoPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");

  const categories = await getAllCategories();

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/hinos" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Voltar aos hinos
      </Link>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Submeter novo hino</h1>
      <p className="mt-2 text-sm text-zinc-600">
        Partilhe um hino que não está no Hinário oficial. Após aprovação,
        outros usuários poderão enviar partituras e indicar vídeos.
      </p>
      <p className="mt-2 text-xs text-zinc-500">
        Dica: busque antes de criar para evitar duplicatas. Só tem partitura, sem letra?
        Use <Link href="/hinos/partituras" className="text-blue-600 hover:underline">Partituras avulsas</Link>.
        Veja as <Link href="/hinos/como-funciona" className="text-blue-600 hover:underline">boas práticas</Link>.
      </p>

      {!user.emailVerifiedAt && (
        <p className="mt-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3">
          Confirme seu e-mail antes de submeter hinos.
        </p>
      )}

      <NovoHinoForm categories={categories} />
    </div>
  );
}
