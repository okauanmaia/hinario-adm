import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/(auth)/actions";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
        <Link href="/" className="font-semibold tracking-tight">
          Banco de Partituras
        </Link>
        <nav className="text-sm text-zinc-600 flex gap-5 items-center">
          <Link href="/" className="hover:text-zinc-900">
            Hinário
          </Link>
          <a
            href="/propers/propers.html"
            className="hover:text-zinc-900"
            title="Propers da Missa (canto gregoriano)"
          >
            Propers
          </a>
          {user?.role === "admin" && (
            <Link href="/admin" className="hover:text-zinc-900">
              Admin
            </Link>
          )}
          {user ? (
            <>
              <Link href="/minha-conta" className="hover:text-zinc-900">
                {user.name.split(" ")[0]}
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="text-zinc-500 hover:text-zinc-900"
                >
                  Sair
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/cadastro" className="hover:text-zinc-900">
                Cadastrar
              </Link>
              <Link href="/entrar" className="hover:text-zinc-900">
                Entrar
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
