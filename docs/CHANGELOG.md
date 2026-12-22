# Histórico de mudanças — Licita Intelligence

## Atualizações em `main` (`adf4ccb`, PRs #19 `321dc10`, #20 `386994f`, #21 `dc20141`)

- Separação explícita entre dados oficiais (`official`) e demonstrativos (`DEMO_MODE=true`), com colunas de proveniência (`source_type`, `source_url`, `collected_at`) em `procurements`.
- Sincronização inicial com a API de consulta do PNCP (`/v1/contratacoes/publicacao`) em `server.ts` e `src/pncp.ts`, com paginação, timeout de 20s, retry com backoff exponencial em 429/5xx, validação de schema, checkpoint/retomada (`resume: true`) e tabela `sync_executions`.
- Autenticação por e-mail/senha (`scrypt` em `src/auth.ts`), sessões opacas em cookie HTTP-only (`licita_session`), tabelas `organizations`, `users`, `organization_memberships` e `sessions`, controle de papel (`owner`/`admin` em sincronização PNCP e análise Gemini) e isolamento por organização em `/api/viability` e `/api/tracking`.
- Revisão do cálculo de viabilidade em `src/financial.ts` (tributos e margem líquida sobre a receita, lucro bruto/líquido separados, preço mínimo e validação estrita de entradas).
- Suíte inicial de testes unitários (`bun run test` / `tsx --test tests/*.test.ts`) em `tests/{auth,financial,pncp}.test.ts`.

## Base documentada em `main` (`8621d96`, após `30d5b44`)

- SPA React e API Express com SQLite local.
- Dados iniciais de demonstração para o painel, o radar e as consultas de preços, sem integração com o PNCP.
- Simulador de viabilidade e acompanhamento de oportunidades gravados no SQLite, sem autenticação.
- Rota de análise de texto com o SDK `@google/genai`, condicionada à configuração de uma chave.

Este histórico descreve o código em `main`, não um lançamento versionado: não há tag `1.0.0` no repositório e o manifesto declara `0.0.0`. Consulte o [roteiro](ROADMAP.md) para o que ainda não foi implementado.
