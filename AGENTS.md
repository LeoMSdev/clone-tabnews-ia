# AGENTS.md

Este repositório é um projeto do curso.dev: um clone do TabNews (tabnews.com.br), implementado com auxílio de agentes de IA.

## Stack

- **Framework:** Next.js (App Router)
- **Linguagem:** TypeScript + React

## Rotas e testes E2E

- **Toda rota deve ter um teste E2E** em `e2e/`. Não crie uma rota sem seu teste.
- O teste deve acessar **o servidor de verdade** (build de produção subido por `e2e/helpers/server.ts`) e **o banco de dados de verdade**. Não use mocks, stubs ou servidores fake para rotas.
- Quando a rota consulta dados, o teste deve consultar o mesmo banco diretamente (via `pg`) para validar os valores retornados.
- Pré-requisitos: `docker compose up -d --wait` (Postgres 19.0) e as credenciais em `.env.development`, que o helper carrega no servidor de teste.
- Para rodar: `npm run build && npm run test:e2e`.
- Ao adicionar uma rota, use `startServer()` do helper no `beforeAll` e `server.stop()` no `afterAll`, seguindo `e2e/status.test.ts`.
