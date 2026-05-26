import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { HeaderNav } from "./header-nav";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const navUser = user ? { name: user.name, role: user.role } : null;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
        <Link href="/" className="font-semibold tracking-tight">
          Banco de Partituras
        </Link>
        <HeaderNav user={navUser} />
      </div>
    </header>
  );
}
