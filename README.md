# Banco de Partituras — Hinário da Administração

Banco público de partituras dos hinos do Hinário da Administração, com busca
por número, título ou trecho da letra, e (em fases futuras) upload de
partituras pelos próprios músicos, com aprovação por administradores.

Veja o roadmap completo em [`PRD-Banco-de-Partituras.md`](./PRD-Banco-de-Partituras.md).

## Estrutura do repositório

```
.
├── HINÁRIO NOVO CORRETO.docx (1).md   ← fonte da letra dos hinos (605)
├── PRD-Banco-de-Partituras.md         ← documento de produto
├── .nvmrc                             ← versão de Node recomendada (22 LTS)
└── web/                               ← aplicação Next.js
    ├── src/app/                       ← rotas (App Router)
    ├── src/components/                ← componentes React
    ├── src/data/hymns.json            ← hinos gerados a partir do markdown
    ├── src/lib/hymns.ts               ← loader e busca
    └── scripts/parse-hymnal.mjs       ← parser do markdown → JSON
```

## Desenvolvimento local

Pré-requisito: Node.js **>= 20.9** (recomendado 22 LTS — use `nvm use`).

```bash
cd web
npm install
npm run dev          # http://localhost:3000
```

Para regerar o JSON dos hinos depois de editar o markdown:

```bash
cd web
node scripts/parse-hymnal.mjs
```

## Build de produção

```bash
cd web
npm run build
npm start            # http://localhost:3000
```

Configurável com `PORT=8080 npm start`.

## Deploy em VPS

O `next.config.ts` está com `output: "standalone"`, o que faz o `next build`
gerar uma pasta `web/.next/standalone/` auto-contida, com `server.js` e
somente os módulos `node_modules` realmente necessários em runtime. Isso
elimina a necessidade de rodar `npm install` na VPS.

Passos:

```bash
# Na sua máquina ou no CI:
cd web
npm ci
npm run build

# Os artefatos prontos para deploy ficam em:
#   web/.next/standalone/        ← código + minimal node_modules
#   web/.next/static/            ← assets estáticos do Next
#   web/public/                  ← favicons, imagens públicas

# Empacote os três e copie para a VPS:
tar czf hinario.tar.gz -C web .next/standalone .next/static public

# Na VPS:
mkdir -p /opt/hinario && cd /opt/hinario
tar xzf /tmp/hinario.tar.gz
# Mova static e public para os locais esperados pelo standalone:
mv .next/static .next/standalone/.next/static
mv public        .next/standalone/public

# Suba o servidor (Node 20+):
PORT=3000 node .next/standalone/server.js
```

Para manter rodando, use `pm2`, `systemd` ou similar:

```bash
# Exemplo systemd unit (/etc/systemd/system/hinario.service):
[Unit]
Description=Hinario web
After=network.target

[Service]
Environment=PORT=3000 NODE_ENV=production
WorkingDirectory=/opt/hinario/.next/standalone
ExecStart=/usr/bin/node server.js
Restart=on-failure
User=www-data

[Install]
WantedBy=multi-user.target
```

Coloque atrás de um reverse proxy (nginx/Caddy) com TLS.

## Stack

- **Next.js 16** (App Router, Turbopack)
- **React 19**
- **Tailwind CSS 4**
- **TypeScript 5**

Sem dependência de Vercel, AWS ou qualquer serviço externo nesta fase.
