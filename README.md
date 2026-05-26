# Banco de Partituras — Hinário da Administração

Banco público de partituras dos hinos do Hinário da Administração, com busca
por número, título ou trecho da letra, upload de partituras pelos próprios
músicos com aprovação por administradores, e ferramenta integrada de
Propers da Missa (canto gregoriano, calendário tradicional 1962).

Veja o roadmap completo em [`PRD-Banco-de-Partituras.md`](./PRD-Banco-de-Partituras.md).

## Estrutura do repositório

```
.
├── HINÁRIO NOVO CORRETO.docx (1).md   ← fonte da letra dos hinos (605)
├── PRD-Banco-de-Partituras.md         ← documento de produto
├── .nvmrc                             ← Node recomendado (22 LTS)
└── web/                               ← aplicação Next.js
    ├── .env.example                   ← variáveis de ambiente
    ├── drizzle/                       ← migrações SQL (geradas)
    ├── drizzle.config.ts              ← config do Drizzle Kit
    ├── public/propers/                ← cópia do jgabc Propers Tool
    ├── scripts/parse-hymnal.mjs       ← markdown → JSON
    └── src/
        ├── app/                       ← rotas (App Router)
        │   ├── (auth)/                ← cadastro, login, reset, conta
        │   ├── admin/                 ← fila de aprovação
        │   ├── api/score/[id]/file/   ← serve PDFs com ACL
        │   └── hino/[number]/         ← detalhe + upload de partitura
        ├── components/                ← UI compartilhada
        ├── db/                        ← schema + cliente Drizzle/SQLite
        ├── data/hymns.json            ← hinos parseados
        └── lib/                       ← auth, email, env, storage
```

## Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19**
- **Tailwind CSS 4**
- **TypeScript 5**
- **SQLite** via **better-sqlite3** + **Drizzle ORM**
- **bcryptjs** para senhas, sessões em cookie assinado
- **nodemailer** para verificação e recuperação de senha (SMTP em prod,
  stdout em dev)

Tudo self-hosted — sem dependência de Vercel, AWS, Clerk ou serviço externo.

## Desenvolvimento local

Pré-requisito: Node.js **>= 20.9** (recomendado 22 LTS — use `nvm use`).

```bash
cd web
cp .env.example .env.local       # ajuste se quiser
npm install
npm run dev                       # http://localhost:3000
```

Na primeira execução, o app cria `data/hinario.sqlite`, roda as migrações
e seedha os 570 hinos do JSON automaticamente.

O **primeiro usuário** que se cadastrar com o e-mail definido em
`ADMIN_EMAIL` vira admin. Por padrão é `admin@example.org`.

Para regerar o JSON dos hinos depois de editar o markdown:

```bash
cd web
node scripts/parse-hymnal.mjs
```

Para criar novas migrações depois de editar `src/db/schema.ts`:

```bash
cd web
npx drizzle-kit generate
```

## Build de produção

```bash
cd web
npm install
npm run build
```

A app está configurada com `output: "standalone"` — o build produz
`web/.next/standalone/` auto-contida, com `server.js` e somente os módulos
runtime estritamente necessários.

## Deploy em VPS

```bash
# Na sua máquina ou no CI:
cd web && npm ci && npm run build

# Os três artefatos prontos pra deploy:
tar czf hinario.tar.gz \
  -C web .next/standalone .next/static public drizzle

# Na VPS:
mkdir -p /opt/hinario && cd /opt/hinario
tar xzf /tmp/hinario.tar.gz
mv .next/static .next/standalone/.next/static
mv public        .next/standalone/public
mv drizzle       .next/standalone/drizzle

# Dados persistentes — sobrevivem a redeploys:
mkdir -p /var/lib/hinario/uploads
chown -R www-data:www-data /var/lib/hinario

# Configurar ambiente:
cat > /etc/hinario.env <<EOF
NODE_ENV=production
PORT=3000
SESSION_SECRET=$(openssl rand -hex 32)
ADMIN_EMAIL=kauanmaia@padreleonardo.com
APP_URL=https://hinario.seudominio.com
DATABASE_URL=/var/lib/hinario/hinario.sqlite
UPLOADS_DIR=/var/lib/hinario/uploads
SMTP_HOST=smtp.padreleonardo.com
SMTP_PORT=587
SMTP_USER=no-reply@padreleonardo.com
SMTP_PASS=seu-segredo
SMTP_FROM=Banco de Partituras <no-reply@padreleonardo.com>
EOF
chmod 600 /etc/hinario.env

# Subir o servidor:
cd /opt/hinario/.next/standalone
env $(cat /etc/hinario.env) node server.js
```

Unit systemd (`/etc/systemd/system/hinario.service`):

```ini
[Unit]
Description=Banco de Partituras (Hinário)
After=network.target

[Service]
EnvironmentFile=/etc/hinario.env
WorkingDirectory=/opt/hinario/.next/standalone
ExecStart=/usr/bin/node server.js
Restart=on-failure
User=www-data
ReadWritePaths=/var/lib/hinario

[Install]
WantedBy=multi-user.target
```

Coloque atrás de nginx/Caddy com TLS.

### Backup

Os dados sensíveis (usuários, sessões, partituras) ficam em dois lugares:

- `/var/lib/hinario/hinario.sqlite` — banco de dados
- `/var/lib/hinario/uploads/` — arquivos PDF/imagem

Backup é simplesmente `tar -czf hinario-backup-$(date +%F).tar.gz /var/lib/hinario`.
Recomendo cron diário copiando pra fora do servidor.

## Variáveis de ambiente

Veja [`web/.env.example`](./web/.env.example). As essenciais em produção:

| Variável | Por quê |
|---|---|
| `SESSION_SECRET` | Assina cookies de sessão. **Obrigatório** em prod. |
| `ADMIN_EMAIL` | Primeiro usuário cadastrado com este e-mail vira admin. |
| `APP_URL` | URL pública, usada nos links dentro dos e-mails. |
| `DATABASE_URL` | Caminho do arquivo SQLite (default: `./data/hinario.sqlite`). |
| `UPLOADS_DIR` | Pasta onde os PDFs ficam (default: `/var/lib/hinario/uploads` em prod). |
| `SMTP_HOST` etc. | Servidor SMTP. Sem isso, e-mails saem no stdout — útil em dev. |

## Funcionalidades atuais

- 570 hinos do Hinário disponíveis com busca instantânea.
- Cadastro de músico com verificação por e-mail (necessária para upload).
- Recuperação de senha por e-mail.
- Upload de partituras (PDF/JPG/PNG, até 20 MB), com metadados
  (título, tipo de arranjo, tom, observações) e declaração de autoria.
- Fila de aprovação para administradores (aprovar / rejeitar com motivo
  / excluir).
- Visualização inline e download dos PDFs aprovados.
- Página "Minha conta" com status, reenvio de verificação, troca de senha
  e histórico das próprias partituras.
- Ferramenta de Propers da Missa (cópia local de jgabc) com canto
  gregoriano renderizado, calendário tradicional 1962 e Novus Ordo.

## Roadmap

Próximas fases planejadas:

- **Acervo extra** — hinos fora do Hinário oficial, organizados por
  categorias (mariano, natal, quaresma, etc.).
- **Listas pessoais** — "Repertório do Domingo X" como conjunto
  combinado de partituras para download.
- **Notificações por e-mail** — admin recebe ao chegar nova partitura;
  músico recebe quando a sua é aprovada ou rejeitada.
