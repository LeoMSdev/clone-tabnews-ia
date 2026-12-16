# clone-tabnews-ia

Implementação do https://tabnews.com.br para o https://curso.dev utilizando agentes de IA

## Banco de dados local

O Postgres 19.0 roda em Docker via `compose.yaml`. As credenciais ficam em `.env.development` (ignorado pelo git); use `.env.example` como referência.

```bash
docker compose up -d --wait  # sobe o banco na porta 5432
docker compose down          # para o banco (os dados são mantidos no volume)
docker compose logs -f       # acompanha os logs
```

O Next.js carrega `.env.development` automaticamente em `npm run dev`. A aplicação usa `DATABASE_URL` quando ela existe (por exemplo, a URL do Neon configurada no Preview da Vercel, com SSL habilitado); sem ela, monta a conexão a partir de `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_HOST` e `POSTGRES_PORT`. Conexões com `sslmode=disable` ou para `localhost` não usam TLS.

## Rotas

- `GET /api/v1/status`: retorna `updated_at` (data/hora atual) e `database` com `version`, `max_connections` e `open_connections` do Postgres.

## Testes

- `npm test`: testes unitários com Vitest.
- `npm run test:e2e`: faz o build, sobe o servidor de produção, verifica que a home retorna 200 com "Em Construção" e que um endereço inexistente retorna 404, e desliga o servidor ao final.
