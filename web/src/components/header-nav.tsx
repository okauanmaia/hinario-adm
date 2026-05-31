"use client";

import { useState } from "react";
import Link from "next/link";
import { logoutAction } from "@/app/(auth)/actions";

type Props = {
  user: { name: string; role: "musico" | "admin" } | null;
};

export function HeaderNav({ user }: Props) {
  const [open, setOpen] = useState(false);
  const firstName = user?.name.split(" ")[0];
  const close = () => setOpen(false);

  return (
    <>
      {/* Hamburger trigger — only visible on small screens */}
      <button
        type="button"
        className="sm:hidden inline-flex items-center justify-center rounded-md p-2 text-zinc-700 hover:bg-zinc-100"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((s) => !s);
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {open ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </>
          ) : (
            <>
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </>
          )}
        </svg>
      </button>

      {/* Nav — inline on sm:+, collapsible panel on mobile */}
      <nav
        className={
          "text-sm text-zinc-600 items-center " +
          "sm:flex sm:gap-5 sm:static sm:bg-transparent sm:border-0 sm:p-0 sm:shadow-none " +
          (open
            ? "flex flex-col gap-3 absolute top-full inset-x-0 bg-white border-b border-zinc-200 px-4 py-4 shadow-sm items-start"
            : "hidden")
        }
      >
        <Link href="/" className="hover:text-zinc-900" onClick={close}>
          Hinário
        </Link>
        <Link href="/hinos" className="hover:text-zinc-900" onClick={close}>
          Hinos
        </Link>
        <Link
          href="/propers"
          className="hover:text-zinc-900"
          title="Propers da Missa (canto gregoriano)"
          onClick={close}
        >
          Propers
        </Link>
        {user?.role === "admin" && (
          <Link href="/admin" className="hover:text-zinc-900" onClick={close}>
            Admin
          </Link>
        )}
        {user ? (
          <>
            <Link href="/minha-conta" className="hover:text-zinc-900" onClick={close}>
              {firstName}
            </Link>
            <form action={logoutAction} onSubmit={close}>
              <button type="submit" className="text-zinc-500 hover:text-zinc-900">
                Sair
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/cadastro" className="hover:text-zinc-900" onClick={close}>
              Cadastrar
            </Link>
            <Link href="/entrar" className="hover:text-zinc-900" onClick={close}>
              Entrar
            </Link>
          </>
        )}
      </nav>
    </>
  );
}
