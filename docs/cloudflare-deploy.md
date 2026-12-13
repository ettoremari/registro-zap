# Publicar no Cloudflare Pages e Workers

O frontend estático pode ser hospedado no Cloudflare Pages, e a API Express roda no Cloudflare Workers com o adaptador HTTP do runtime Node.js. Ambos fornecem HTTPS em seus domínios `pages.dev` e `workers.dev`. Os planos gratuitos têm limites de uso; consulte os preços atuais da Cloudflare.

## 1. Publicar o site no Pages

Depois que a implementação estiver na branch `main` do GitHub:

1. No Cloudflare Dashboard, abra **Workers & Pages** e crie uma aplicação **Pages** conectada ao GitHub.
2. Selecione o repositório `registro-zap` e a branch `main`.
3. Configure o diretório raiz como `frontend`, o comando de build como `npm run build` e o diretório de saída como `dist`.
4. Salve e aguarde o primeiro deploy. Anote o endereço HTTPS `https://<projeto>.pages.dev`.

## 2. Publicar a API no Workers

Na raiz local do repositório, abra o PowerShell e execute:

```powershell
cd backend
npm.cmd install
npx.cmd wrangler login
```

Edite `wrangler.jsonc` e altere `CORS_ORIGIN` para o endereço exato do Pages obtido acima, sem barra final. Então cadastre cada credencial R2 como um secret; o Wrangler solicitará o valor no terminal:

```powershell
npx.cmd wrangler secret put CLOUDFLARE_ACCOUNT_ID
npx.cmd wrangler secret put CLOUDFLARE_R2_BUCKET
npx.cmd wrangler secret put CLOUDFLARE_R2_ACCESS_KEY_ID
npx.cmd wrangler secret put CLOUDFLARE_R2_SECRET_ACCESS_KEY
```

Faça o deploy:

```powershell
npm.cmd run deploy
```

Anote o URL HTTPS `workers.dev` exibido pelo Wrangler. Se o subdomínio `workers.dev` ainda não estiver ativado, siga a indicação do painel da Cloudflare para ativá-lo.

## 3. Conectar o frontend à API

No projeto Pages, abra **Settings → Variables and Secrets** e adicione, para o ambiente **Production**:

```text
VITE_API_URL=https://<nome-do-worker>.<subdominio>.workers.dev
```

Salve e faça um novo deploy do Pages. O frontend usa essa variável durante o build; não coloque as credenciais R2 em variáveis `VITE_*`.

O `CORS_ORIGIN` em `backend/wrangler.jsonc` deve continuar correspondendo exatamente ao domínio Pages. Se editar esse valor depois de publicar, faça um novo deploy do Worker com `npm.cmd run deploy`.

## 4. Verificar

Abra `https://<nome-do-worker>.<subdominio>.workers.dev/api/health`; a resposta deve indicar `status: ok`. Depois abra o domínio `pages.dev` no celular e envie um registro de teste. Os arquivos devem aparecer no bucket R2 sob `REGISTROS/`.

O bucket deve permanecer privado. O formulário não exige autenticação, então qualquer pessoa que conheça o URL do Pages poderá enviar registros; compartilhe o endereço com cuidado e não inclua dados pessoais de saúde identificáveis sem os controles e autorizações adequados.
