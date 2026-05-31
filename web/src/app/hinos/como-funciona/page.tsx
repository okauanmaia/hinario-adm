import Link from "next/link";
import { CommunityNav } from "@/components/community-nav";

export const metadata = {
  title: "Como funciona — Hinos da Comunidade",
  description: "Regras e boas práticas para enviar hinos, partituras e organizar repertórios.",
};

function Section({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex gap-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
        {n}
      </span>
      <div>
        <h2 className="font-semibold tracking-tight">{title}</h2>
        <div className="mt-1 text-sm text-zinc-600 space-y-1">{children}</div>
      </div>
    </section>
  );
}

export default function ComoFuncionaPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <CommunityNav active="ajuda" />

      <h1 className="text-3xl font-semibold tracking-tight">Como funciona</h1>
      <p className="mt-2 text-zinc-600">
        Esta é a área da comunidade — separada do Hinário oficial (que permanece fixo). Aqui os
        músicos colaboram com hinos, partituras e repertórios. Algumas regras simples mantêm tudo
        organizado e útil para todos.
      </p>

      {/* O que é cada coisa */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <h3 className="font-medium">Hinos</h3>
          <p className="mt-1 text-sm text-zinc-600">
            Cânticos com letra. Cada hino pode reunir várias partituras e vídeos.
          </p>
          <Link href="/hinos" className="mt-2 inline-block text-sm text-blue-600 hover:underline">Ver hinos →</Link>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <h3 className="font-medium">Partituras avulsas</h3>
          <p className="mt-1 text-sm text-zinc-600">
            Partituras sem letra — instrumentais e arranjos que não estão ligados a um hino.
          </p>
          <Link href="/hinos/partituras" className="mt-2 inline-block text-sm text-blue-600 hover:underline">Ver partituras →</Link>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4">
          <h3 className="font-medium">Pacotes</h3>
          <p className="mt-1 text-sm text-zinc-600">
            Repertórios ordenados (montados pela administração) misturando hinos e partituras.
          </p>
          <Link href="/hinos/pacotes" className="mt-2 inline-block text-sm text-blue-600 hover:underline">Ver pacotes →</Link>
        </div>
      </div>

      {/* Regras */}
      <h2 className="mt-10 text-xl font-semibold tracking-tight">Boas práticas</h2>
      <div className="mt-5 space-y-6">
        <Section n={1} title="Busque antes de criar">
          <p>
            Antes de cadastrar um hino novo, confira se ele já existe (no Hinário oficial ou na
            comunidade). Evite duplicatas — se o hino já existe, apenas adicione sua partitura a ele.
          </p>
        </Section>
        <Section n={2} title="Use o tipo certo">
          <p>
            Tem letra? Cadastre como <strong>hino</strong>. É só uma partitura instrumental ou um
            arranjo solto? Use <strong>partitura avulsa</strong>. Isso mantém a busca limpa.
          </p>
        </Section>
        <Section n={3} title="Categorize">
          <p>
            Marque uma ou mais categorias (Penitência, Ofertório, Advento, etc.). É o que permite
            encontrar o material por momento da celebração e tempo litúrgico.
          </p>
        </Section>
        <Section n={4} title="Títulos claros e descritivos">
          <p>
            Prefira títulos que identifiquem o arranjo, o tom ou o instrumento. Ex.: “Coral SATB em
            Ré” em vez de “partitura 1”.
          </p>
        </Section>
        <Section n={5} title="Declare os direitos">
          <p>
            Só envie material de domínio público, de autoria própria ou com autorização do autor.
            Ao enviar, você confirma isso.
          </p>
        </Section>
        <Section n={6} title="Aprovação">
          <p>
            Hinos e partituras enviados passam por revisão de um administrador antes de aparecerem
            publicamente. Você é avisado por e-mail quando for aprovado ou se houver ajustes.
          </p>
        </Section>
      </div>

      <div className="mt-10 rounded-lg border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-600">
        <p className="font-medium text-zinc-800">Para administradores</p>
        <ul className="mt-2 list-disc pl-5 space-y-1">
          <li>Aprovar/rejeitar envios na <Link href="/admin" className="text-blue-600 hover:underline">fila de aprovação</Link>.</li>
          <li>Criar e gerenciar categorias em <Link href="/admin/categorias" className="text-blue-600 hover:underline">Categorias</Link>.</li>
          <li>Ocultar do público hinos ou partituras inadequados (reversível) pelo botão na página do item.</li>
          <li>Montar pacotes/repertórios, arrastar para ordenar e marcar categorias.</li>
        </ul>
      </div>
    </div>
  );
}
