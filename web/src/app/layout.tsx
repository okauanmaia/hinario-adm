import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";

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
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-zinc-200 mt-12">
          <div className="mx-auto max-w-5xl px-6 py-6 text-xs text-zinc-500">
            Hinário da Administração · {new Date().getFullYear()}
          </div>
        </footer>
      </body>
    </html>
  );
}
