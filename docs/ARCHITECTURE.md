# Arquitetura — Licita Intelligence

## Implementado

A aplicação roda em um único processo. O Express expõe a API JSON e usa o Vite como middleware em desenvolvimento. O código configura o Express para servir a SPA a partir de `dist/` em modo de produção; veja a [limitação de inicialização](DEPLOYMENT.md).

- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite e ícones de `lucide-react`. O painel usa componentes React estilizados com Tailwind, sem Recharts (que não consta do manifesto nem do lockfile).
- **Backend:** Node.js, TypeScript e Express. `server.ts` abre o SQLite local (`licita.db`) por meio de `better-sqlite3` (veja o [esquema](DATABASE.md)) e importa os módulos `src/auth.ts` (hash de senhas `scrypt` e tokens opacos), `src/financial.ts` (cálculo de viabilidade) e `src/pncp.ts` (adaptador HTTP da API de consulta do PNCP).
- **Modo de dados:** por padrão o servidor opera em modo `official` e não cria registros fictícios; o seed demonstrativo (`source_type = 'demo'`) só é inserido quando `DEMO_MODE=true` e a tabela `procurements` está vazia.
- **Autenticação e isolamento:** sessões opacas persistidas na tabela `sessions` e enviadas via cookie HTTP-only `licita_session` autenticam rotas privadas e derivam `organizationId` e `role` no servidor (veja [Segurança](SECURITY.md)).
- **IA:** `POST /api/ai/analyze-edital` (restrita a usuários autenticados com papel `owner` ou `admin`) chama `ai.interactions.create` com o SDK `@google/genai`. O único modelo configurado no código é `gemini-helium`. A rota envia texto, não arquivos, e não busca o edital no PNCP.

| Método e rota | Acesso | Comportamento |
| --- | --- | --- |
| `POST /api/auth/register` | Pública | Cria organização, usuário (`owner`) e sessão em cookie HTTP-only `licita_session`. |
| `POST /api/auth/login` | Pública | Valida e-mail e senha (`scrypt`) e cria sessão para a organização ativa do usuário. |
| `POST /api/auth/logout` | Pública | Remove a sessão no SQLite (se presente) e limpa o cookie `licita_session`. |
| `GET /api/auth/me` | Autenticada | Retorna usuário autenticado, papel e organização ativa. |
| `GET /api/stats` | Pública | Agrega contratações do `source_type` ativo (`official` ou `demo`), observações de preço e o último registro de `sync_executions` do PNCP. |
| `GET /api/sync/status` | Autenticada | Retorna a execução mais recente e até 20 execuções recentes de `sync_executions` (`source = 'pncp'`). |
| `POST /api/sync/pncp` | Autenticada (`owner`, `admin`) | Sincroniza contratações por publicação do PNCP com paginação, timeout, retry com backoff exponencial, upsert por `pncp_id` e checkpoint/retomada (`resume: true`). |
| `GET /api/procurements` | Pública | Lista contratações do `source_type` ativo por `publication_date DESC`. Aceita filtros `q` (objeto ou órgão), `uf`, `modality`, `status`, `min_value` e `max_value`. |
| `GET /api/procurements/:id` | Pública (tracking por sessão) | Retorna contratação do `source_type` ativo, itens e `tracking` da organização autenticada (ou valores padrão quando sem sessão/registro); responde `404` se a contratação não existir. |
| `GET /api/products/search` | Pública | Busca observações locais em `price_observations` por nome ou categoria (`q`) e calcula mínimo, máximo, média, mediana e desvio padrão. |
| `GET /api/viability` e `POST /api/viability` | Autenticada | Listam simulações da organização da sessão e calculam/gravam uma nova simulação via `calculateViability`, respectivamente. |
| `GET /api/tracking` e `POST /api/tracking` | Autenticada | Listam o acompanhamento (CRM) da organização da sessão e inserem ou atualizam um registro por `(organization_id, procurement_id)`. |
| `POST /api/ai/analyze-edital` | Autenticada (`owner`, `admin`) | Envia o texto recebido ao Gemini (`gemini-helium`) e retorna a análise em JSON. |

## Futuro

Ainda dependem de trabalho futuro: migração para PostgreSQL com migrations versionadas, ampliação do adaptador PNCP (itens detalhados, contratos, atas e sincronização agendada), convites e gestão completa de membros/múltiplas organizações por usuário, e persistência de favoritos e buscas salvas. Consulte o [roteiro](ROADMAP.md).
