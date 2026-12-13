# Configuração do Cloudflare R2

## Criar o bucket e as credenciais

1. No painel Cloudflare, abra **R2 Object Storage** e crie um bucket.
2. Crie uma chave de API S3 com permissão de leitura e gravação somente nesse bucket. Guarde o Access Key ID e o Secret Access Key; o segredo é exibido apenas na criação.
3. Obtenha o Account ID no painel Cloudflare.
4. Copie `backend/.env.example` para `backend/.env` e preencha as variáveis:

   ```dotenv
   CLOUDFLARE_ACCOUNT_ID=seu-account-id
   CLOUDFLARE_R2_BUCKET=nome-do-bucket
   CLOUDFLARE_R2_ACCESS_KEY_ID=sua-access-key-id
   CLOUDFLARE_R2_SECRET_ACCESS_KEY=sua-secret-access-key
   ```

O endpoint S3 é formado pelo backend como `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`. Os objetos são privados por padrão; não configure um domínio público se não quiser expor as fotos.

## Executar localmente

```bash
npm --prefix backend install
npm --prefix frontend install
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run dev:backend
npm run dev:frontend
```

O backend deve receber as variáveis R2 no seu ambiente. Em hospedagem, configure-as como segredos/variáveis do serviço que executa o backend. Vincular uma conta Cloudflare ao GitHub não disponibiliza essas chaves automaticamente para a aplicação; não as salve no repositório nem em variáveis `VITE_*`.

Cada registro é armazenado sob `REGISTROS/AAAA-MM-DD - Local/`, com `registro.txt` e os objetos das fotos. Se o nome já estiver ocupado, é acrescentado um sufixo numérico.
