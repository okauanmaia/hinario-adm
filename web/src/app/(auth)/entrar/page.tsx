"use client";

import Image from "next/image";
import { useActionState, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { loginAction, type ActionResult } from "../actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<ActionResult | undefined, FormData>(
    loginAction,
    undefined,
  );
  const [email, setEmail] = useState("");
  const passwordRef = useRef<HTMLInputElement>(null);

  // Quando há erro, foca o campo de senha para o usuário digitar novamente
  // sem precisar rolar ou clicar — e o e-mail permanece preenchido.
  useEffect(() => {
    if (state?.error) {
      passwordRef.current?.focus();
      passwordRef.current?.select();
    }
  }, [state]);

  return (
    <div className="relative min-h-[calc(100vh-65px)] flex items-center justify-center">

      {/* Pintura como fundo */}
      <Image
        src="/santa_cecilia_1920x1080.png"
        alt="Santa Cecília com anjo músico"
        fill
        className="object-cover object-center"
        priority
      />

      {/* Overlay escuro para garantir contraste legível */}
      <div className="absolute inset-0 bg-black/65" />

      {/* Card glassmorphism */}
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl border border-white/20 bg-white/[0.12] p-8 shadow-2xl backdrop-blur-2xl">

        {/* Ícone musical */}
        <div className="flex justify-center mb-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/10 shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
          </div>
        </div>

        {/* Cabeçalho centrado */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Banco de Partituras
          </h1>
          <p className="mt-1.5 text-sm font-medium text-white/60 uppercase tracking-widest">
            Hinário da Administração
          </p>
        </div>

        {/* Divisória */}
        <div className="mb-6 h-px bg-white/15" />

        <form action={formAction} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-white/90 mb-1.5"
            >
              E-mail
            </label>
            {/* Input controlado: o e-mail persiste mesmo após submit com erro */}
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/30 bg-white/20 px-4 py-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/60 focus:ring-2 focus:ring-white/20 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-white/90 mb-1.5"
            >
              Senha
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              ref={passwordRef}
              className="w-full rounded-lg border border-white/30 bg-white/20 px-4 py-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:border-white/60 focus:ring-2 focus:ring-white/20 transition-colors"
            />
          </div>

          {/* Erro */}
          {state?.error && (
            <div className="rounded-lg border border-red-400/50 bg-red-500/25 px-4 py-2.5 text-sm font-medium text-red-100">
              {state.error}
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 w-full rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-zinc-900 shadow-md hover:bg-white/90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {pending ? "Entrando…" : "Entrar"}
          </button>

          <div className="flex justify-between pt-1 text-sm text-white/50">
            <Link href="/esqueci-senha" className="hover:text-white transition-colors">
              Esqueci minha senha
            </Link>
            <Link href="/cadastro" className="hover:text-white transition-colors">
              Criar conta
            </Link>
          </div>
        </form>
      </div>

      {/* Crédito da pintura */}
      <p className="absolute bottom-4 left-0 right-0 text-center text-white/30 text-xs italic">
        Santa Cecília — padroeira da música sacra
      </p>
    </div>
  );
}
