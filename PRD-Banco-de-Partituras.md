# PRD — Banco de Partituras do Hinário da Administração

**Autor:** Kauan Maia
**Status:** Rascunho inicial
**Data:** 2026-05-26

---

## 1. Contexto e problema

Hoje a Administração não possui um banco centralizado de partituras vinculadas aos hinos do Hinário. Cada coral guarda suas próprias partituras (em PDF, papel, ou nada), e quando um músico precisa de uma partitura específica de um hino — especialmente em outro tom, ou em uma versão diferente — não há onde buscar de forma rápida.

O Hinário oficial tem **~605 hinos numerados** (`01 - Convite gentil` … `605 - Vou cantar`), com letra padronizada no arquivo `HINÁRIO NOVO CORRETO.docx (1).md`. A numeração já é a chave natural de organização.

## 2. Objetivo

Criar uma **plataforma pública** (acessível por todos os músicos da Administração) onde:

1. Cada hino do Hinário tenha uma página com sua letra e **todas as partituras disponíveis** para ele (várias versões: voz, órgão, coral SATB, cifra, etc.).
2. Músicos possam **fazer upload** de novas partituras, vinculando-as a um hino existente ou propondo um hino novo.
3. **Administradores** aprovem vinculações e novas entradas, mantendo a qualidade do acervo.
4. Exista também um **acervo extra** de hinos que não estão no Hinário oficial, organizado por categorias (Mariano, Natal, Quaresma, Adoração, etc.).
5. *(Aspiracional, Fase 2+)* Partituras possam ser **transpostas** dinamicamente em outros tons.

## 3. Usuários e papéis

| Papel | O que pode fazer |
|---|---|
| **Visitante** | Buscar e visualizar/baixar qualquer partitura aprovada. Não precisa de conta. |
| **Músico (logado)** | Tudo do visitante + fazer upload de partituras, propor vincular a um hino, salvar favoritos. |
| **Administrador** | Tudo do músico + aprovar/rejeitar uploads, vincular/desvincular partituras a hinos, editar metadados, gerenciar categorias do acervo extra. |

## 4. Escopo

### Fase 1 — MVP (banco numerado, sem transposição)

Resolve 80% da dor com esforço razoável.

- [ ] Importar os 605 hinos do markdown como entidades no banco (número + título + letra).
- [ ] Página por hino: `/hino/42` mostra número, título, letra e lista de partituras.
- [ ] Página inicial com busca por número, título ou trecho da letra.
- [ ] Upload de PDF de partitura por músicos logados, com metadados: título, tom, arranjo (voz/órgão/SATB/cifra/banda), autor do arranjo, observações.
- [ ] Fluxo de vinculação: ao subir, o músico pede vínculo a um hino existente (busca por número/título) **ou** marca como "hino extra (não está no Hinário)".
- [ ] Fila de aprovação para admins (vinculações pendentes, novos hinos extras).
- [ ] Acervo extra com categorias (CRUD pelo admin).
- [ ] Contas: e-mail + senha, recuperação de senha. (Considerar SSO Google na Fase 1.5.)
- [ ] Download direto do PDF + visualização inline no navegador.

### Fase 2 — Qualidade do acervo

- [ ] Versões e histórico: uma partitura pode ter revisões (v1, v2…) sem quebrar links.
- [ ] Comentários por partitura (músicos relatam erros, sugerem correções).
- [ ] Favoritos e listas pessoais ("Repertório Domingo 14/06").
- [ ] Tags livres além das categorias fixas.
- [ ] Export de "caderno": gerar um PDF combinando várias partituras para um evento.

### Fase 3 — Transposição e edição

- [ ] Aceitar upload de **MusicXML** (formato editável) além de PDF.
- [ ] Para partituras em MusicXML: **transposição dinâmica** no navegador, render em SVG, download em PDF no novo tom.
- [ ] *(Avaliar)* OMR (Optical Music Recognition) para converter PDFs do acervo em MusicXML — ver seção 7.

## 5. Funcionalidades detalhadas

### 5.1 Página do hino

```
/hino/42 — "O Senhor é meu pastor"

Letra completa (do markdown)

Partituras (3):
  ┌─────────────────────────────────────────┐
  │ Coral SATB — Tom: F maior               │
  │ Arranjo: Pe. João • Aprovada em 12/03   │
  │ [Visualizar] [Baixar PDF] [Transpor *]  │
  └─────────────────────────────────────────┘
  ┌─────────────────────────────────────────┐
  │ Voz + órgão — Tom: D maior              │
  │ ...                                     │
  └─────────────────────────────────────────┘

[+ Subir nova partitura para este hino]
```
\* Botão "Transpor" só aparece se a partitura está em MusicXML (Fase 3).

### 5.2 Fluxo de upload + vinculação

1. Músico faz login e clica em "Subir partitura".
2. Sobe o arquivo (PDF ou MusicXML) e preenche metadados.
3. Escolhe: **"Esta partitura é de um hino do Hinário"** ou **"É um hino extra"**.
4. Se Hinário: busca por número/título e seleciona. Se extra: escolhe categoria(s) ou pede criação de uma nova.
5. Submete → entra na **fila de aprovação**.
6. Admin recebe notificação (e-mail + dashboard).
7. Admin aprova ou rejeita com comentário.
8. Aprovado → fica público. Rejeitado → músico recebe feedback e pode reenviar.

### 5.3 Acervo extra

- Estrutura paralela ao Hinário, mas em vez de número fixo, organizada por categorias hierárquicas: `Mariano > Coroação`, `Litúrgico > Quaresma > Cinzas`, etc.
- Cada hino extra tem letra (opcional) e suas partituras, mesmo modelo da página do hinário.

## 6. Modelo de dados (rascunho)

```
User { id, email, name, role: "musico" | "admin", created_at }

Hymn { id, number (1..605, UNIQUE), title, lyrics_md, hinario: true }

ExtraHymn { id, title, lyrics_md?, categories: ManyToMany }

Category { id, name, parent_id? }

Score {
  id,
  title,                    // ex: "SATB para 4 vozes"
  arrangement_type,         // voz, órgão, SATB, cifra, banda...
  key,                      // tom (C, D, Em...)
  file_url,                 // Vercel Blob
  file_type,                // pdf | musicxml
  uploaded_by → User,
  hymn → Hymn? (nullable)
  extra_hymn → ExtraHymn? (nullable)
  status: "pending" | "approved" | "rejected",
  approved_by → User?,
  notes,
  created_at
}

Revision { id, score_id, version, file_url, notes }   // Fase 2
Comment  { id, score_id, user_id, body, created_at }  // Fase 2
Favorite { user_id, score_id }                        // Fase 2
```

## 7. Sobre transposição — a verdade técnica

Esta é a parte onde preciso ser honesto sobre o custo:

**Caso A — Partitura já está em MusicXML:** transposição é trivial. Bibliotecas open-source maduras:
- **music21** (Python, MIT) — parsing, manipulação, transposição.
- **OpenSheetMusicDisplay (OSMD)** — render MusicXML como SVG no navegador. Aceita transposição via API.
- **Verovio** (MIT) — alternativa de render, muito boa qualidade.
- **VexFlow** — render baixo nível, mais flexível.

Stack viável: usuário escolhe tom → JS chama API → backend transpõe com music21 → devolve MusicXML transposto → OSMD renderiza → botão "Baixar PDF" gera PDF a partir do SVG.

**Caso B — Partitura é só um PDF (a maior parte do acervo real):** o problema vira **OMR (Optical Music Recognition)**, e é difícil.
- **Audiveris** (open source, GPL) — melhor OMR livre que existe. Lê PDF/imagem e exporta MusicXML. **Precisão típica: 70-90% em partituras limpas; muito menor em partituras manuscritas, antigas ou complexas.** Toda saída precisa de revisão manual num editor (MuseScore, por ex).
- Alternativas comerciais (PhotoScore, SmartScore, PlayScore) — mais precisas mas pagas e fechadas.

**Implicação prática:** converter 600+ PDFs em MusicXML automaticamente vai gerar erros que precisam de revisão por alguém que saiba ler partitura. Não é viável "ligar um botão e tudo fica transponível".

**Recomendação:**
1. Fase 1 e 2 → trabalhar com PDF puro (banco organizado, sem transposição). Resolve a dor principal.
2. Fase 3 → permitir upload direto de MusicXML para partituras novas. Quem cria a partitura no MuseScore exporta `.musicxml` e sobe; essas ganham transposição automática.
3. Fase 3+ (opcional) → projeto paralelo de mutirão: rodar Audiveris em PDFs prioritários e ter voluntários revisando no MuseScore. Crescimento orgânico.

## 8. Pilha técnica recomendada

| Camada | Escolha | Por quê |
|---|---|---|
| Framework | **Next.js (App Router)** | Cobre frontend + API. SSR para SEO da busca de hinos. |
| Hospedagem | **Vercel** | Deploy via git, free tier dá conta do MVP. |
| Banco | **Neon Postgres** (Vercel Marketplace) | SQL maduro, ramificação por preview, free tier ok. |
| Arquivos (PDFs) | **Vercel Blob** | Integração nativa, signed URLs, sem precisar montar S3. |
| Auth | **Clerk** (Vercel Marketplace) | E-mail/senha + Google + magic link sem código de auth caseiro. Free até 10k MAU. |
| Render de PDF | **react-pdf** ou `<iframe>` | Visualização inline. |
| Fase 3 — render musical | **OpenSheetMusicDisplay** + **music21** (microserviço) | Padrão do mercado pra MusicXML web. |

## 9. Métricas de sucesso

- **Cobertura:** % dos 605 hinos com pelo menos 1 partitura aprovada (meta MVP: 30% em 6 meses).
- **Uso:** músicos ativos/mês.
- **Velocidade de aprovação:** tempo médio entre upload e decisão do admin (meta: < 48h).
- **Crescimento do acervo:** partituras submetidas/mês.

## 10. Riscos e questões abertas

1. **Direitos autorais.** Várias partituras podem ter autoria recente protegida. Política sugerida: ao subir, o músico declara que tem o direito de compartilhar; admin checa em casos duvidosos. Vale revisar com a Administração antes de lançar.
2. **Qualidade variável dos uploads.** Sem revisão, o acervo vira lixão. Aprovação manual segura isso no início, mas escala mal. **Pensar em revisores designados** quando passar de N uploads/semana.
3. **Quem são os admins iniciais?** Definir 2-3 pessoas da Administração com responsabilidade clara.
4. **Categorias do acervo extra.** Precisa ser definido por alguém com conhecimento litúrgico/musical, não inventado por mim.
5. **Mobile.** Músicos vão acessar do celular no coro. UI tem que funcionar bem em tela pequena — isso muda decisões de layout desde o início.
6. **Backup do acervo.** Combinar com Vercel Blob ou snapshot regular para outro storage. Perder o banco depois de 2 anos de uploads seria catastrófico.

## 11. Próximos passos sugeridos

1. **Validar este PRD** com a Administração e com 2-3 músicos representativos.
2. Definir admins e política de direitos autorais (questões 1, 3, 4 acima).
3. Importar os 605 hinos do markdown para um schema SQL (script pontual — eu faço quando o PRD estiver aprovado).
4. Esqueleto do Next.js + Neon + Clerk + Blob no Vercel.
5. MVP de leitura (lista + página do hino) → upload → aprovação → publicação.
6. Iterar.
