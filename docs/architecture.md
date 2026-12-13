# Arquitetura

## Visão geral

O Registro Zap é dividido em duas aplicações independentes:

- `frontend/`: interface React com Vite e TypeScript.
- `backend/`: API Express com TypeScript.
- `docs/`: documentação técnica e operacional.

## Fluxo

1. A interface envia os dados do registro e as fotografias para o backend.
2. O backend valida os dados e imagens e gera o arquivo TXT.
3. O backend cria um prefixo único no bucket Cloudflare R2 e envia o TXT e as fotos.
4. O frontend apresenta o resultado do envio.

O R2 é acessado pela API compatível com S3. As credenciais ficam exclusivamente no backend; objetos não são publicados automaticamente.

## Estrutura de dados planejada

Um registro deverá conter:

- Nome personalizado.
- Descrição.
- Lista de fotografias.
- Nome do prefixo criado no bucket R2.
- Chaves dos objetos TXT e fotografias no prefixo.

## Segurança

Credenciais e tokens não devem ser incluídos no repositório. Utilize os arquivos `.env.example` como referência e mantenha os valores reais em arquivos `.env`, que são ignorados pelo Git.
