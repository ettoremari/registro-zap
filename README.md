# Registro Zap

Registro Zap recebe registros de ações de vacinação. Cada envio cria um prefixo no bucket Cloudflare R2, com data e local no nome, fotos anexadas e um arquivo TXT com as informações preenchidas no formulário.

## Arquitetura

- Frontend: React 19, Vite e TypeScript.
- Backend: Node.js, Express e TypeScript.
- Armazenamento: Cloudflare R2 pela API compatível com S3, usando credenciais mantidas somente no backend.

Estrutura:

```text
frontend/  Interface web
backend/   API Express
docs/      Arquitetura e configuração do Cloudflare R2
```

## Pré-requisitos

- Node.js 22 ou superior.
- npm.
- Conta Cloudflare com um bucket R2 e uma chave de API S3 com permissões para esse bucket.

## Configuração inicial

```bash
npm --prefix frontend install
npm --prefix backend install

cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Os arquivos `.env` são locais e não devem ser enviados ao Git. Siga `docs/cloudflare-r2.md` para configurar o bucket e as credenciais de acesso.

## Executar

Em dois terminais:

```bash
npm run dev:backend
npm run dev:frontend
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`
- Verificação da API: `http://localhost:3001/api/health`

## Scripts

```bash
npm run build
npm run test
```

## Integrações

O formulário aceita data, local, local de vacinação (obrigatório), número de vacinas realizadas, estoque restante, responsável, nome de quem fez a vacina, informações da vacinação e até cinco fotos JPG, PNG ou WebP de até 5 MB cada. Os campos de número de vacinas realizadas e estoque restante aceitam inteiros não negativos. Os objetos ficam sob `REGISTROS/AAAA-MM-DD - Local/`; nomes repetidos recebem um sufixo numérico. Cada prefixo contém `registro.txt` e as fotos.

Configure as variáveis R2 no backend ou como segredos do ambiente de hospedagem. Nunca coloque chaves no frontend, em commits ou em mensagens públicas.

Para publicar o frontend no Cloudflare Pages e a API no Cloudflare Workers, siga [`docs/cloudflare-deploy.md`](docs/cloudflare-deploy.md).
