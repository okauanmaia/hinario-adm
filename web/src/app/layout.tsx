import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Banco de Partituras — Hinário",
  description:
    "Banco público de partituras dos hinos do Hinário da Administração. Busque por número, título ou trecho da letra.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
        <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight">
              Banco de Partituras
            </Link>
            <nav className="text-sm text-zinc-600 dark:text-zinc-400 flex gap-5">
              <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-100">
                Hinário
              </Link>
              <a
                href="/propers/propers.html"
                className="hover:text-zinc-900 dark:hover:text-zinc-100"
                title="Propers da Missa (canto gregoriano)"
              >
                Propers
              </a>
              <span className="text-zinc-400 dark:text-zinc-600" title="Em breve">
                Acervo extra
              </span>
              <span className="text-zinc-400 dark:text-zinc-600" title="Em breve">
                Entrar
              </span>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 dark:border-zinc-800 mt-12">
          <div className="mx-auto max-w-5xl px-6 py-6 text-xs text-zinc-500">
            Hinário da Administração · {new Date().getFullYear()}
          </div>
        </footer>
      </body>
    </html>
  );
}
