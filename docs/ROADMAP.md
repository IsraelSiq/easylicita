# Roteiro — Licita Intelligence

## Implementado em `main`

- Base React 19 / Express e SQLite local (`licita.db`), com separação entre dados oficiais (`official`, padrão) e dados demonstrativos (`DEMO_MODE=true`).
- Autenticação por e-mail/senha (`scrypt`), sessões opacas em cookie HTTP-only (`licita_session`), papéis (`owner`, `admin`, `member`) e isolamento por organização nas simulações de viabilidade e no CRM de oportunidades.
- Integração inicial com a API de consulta do PNCP (`/v1/contratacoes/publicacao`), com paginação, timeout, retry com backoff exponencial, validação de schema, checkpoint/retomada (`resume: true`), registro em `sync_executions` e colunas de proveniência (`source_type`, `source_url`, `collected_at`).
- Painel e radar com filtros, detalhes de contratações e itens, e CRM de oportunidades por organização.
- Consulta de observações locais de preços com mínimo, máximo, média, mediana e desvio padrão.
- Simulador de viabilidade (`src/financial.ts`) com tributos e margem líquida sobre a receita, lucro bruto/líquido separados, preço mínimo (ponto de equilíbrio com margem 0%) e persistência por organização.
- Rota de análise de texto via Gemini (`POST /api/ai/analyze-edital`), restrita a `owner`/`admin` e dependente de `GEMINI_API_KEY`.
- Testes unitários iniciais (`bun run test`) para autenticação, viabilidade financeira e adaptador PNCP (`tests/{auth,financial,pncp}.test.ts`).

## Futuro — não implementado

- Ampliação da ingestão PNCP (itens detalhados, contratos, atas, PCA, backfill agendado) e integração com fontes complementares (como Compras.gov.br).
- Migração para PostgreSQL com migrations versionadas.
- Convites, gestão de membros, troca de papéis e múltiplas organizações por usuário.
- Catálogo normalizado de produtos, buscas salvas, favoritos persistentes e inteligência de fornecedores.
- Perfis tributários por organização e cenários avançados de precificação.
- Cobertura de testes de integração (API/SQLite), interface (E2E) e pipeline de CI conforme o [plano de testes](TEST_PLAN.md).
