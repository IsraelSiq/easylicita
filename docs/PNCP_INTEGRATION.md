# Integração com o PNCP — Licita Intelligence

## Comportamento atual

O backend possui um adaptador inicial da API de consulta do PNCP (`src/pncp.ts` e rotas de sincronização em `server.ts`):

- **Controle de acesso:**
  - `GET /api/sync/status` exige usuário autenticado (`requireAuth`; retorna HTTP `401` sem sessão) e devolve a execução mais recente (`latest`) e o histórico das últimas 20 execuções (`history`) de `sync_executions` onde `source = 'pncp'`.
  - `POST /api/sync/pncp` exige usuário autenticado com papel `owner` ou `admin` (`requireAuth` + `requireRole('owner', 'admin')`; retorna HTTP `401` sem sessão ou `403` para papel `member`).
- **Janela e paginação:**
  - `POST /api/sync/pncp` consulta contratações por publicação (`GET /v1/contratacoes/publicacao`) usando `windowStart` e `windowEnd` (padrão: últimos 30 dias até a data UTC atual, enviados como `dataInicial` e `dataFinal` no formato `YYYYMMDD`) e, opcionalmente, `codigoModalidadeContratacao`.
  - Usa `tamanhoPagina=50` e percorre páginas sequencialmente até o limite de 1000 páginas, encerrando quando a resposta vem vazia, quando `totalPages > 0 && page >= totalPages`, ou quando `totalPages` não é informado e a página retorna menos de 50 registros.
- **Retry, timeout e validação de resposta (`src/pncp.ts`):**
  - `fetchPncpPage` aplica timeout padrão de 20 segundos (`AbortController`) e até 3 tentativas (`retries = 3`).
  - Respostas HTTP `429` e `5xx`, bem como erros de rede (`TypeError`) e timeout (`AbortError`), disparam nova tentativa com backoff exponencial (`500 * 2 ** (attempt - 1)` ms: 500 ms, 1000 ms). Outros status HTTP não-OK falham imediatamente.
  - A resposta aceita lista em `data`, `content` ou array no nível raiz; quando `data` existe e não é lista, o adaptador rejeita o payload como schema drift (`Resposta PNCP inválida: data não é uma lista.`).
- **Persistência, proveniência e checkpoint/retomada:**
  - Extrai o identificador oficial (`extractPncpId`: `numeroControlePNCP`, `numeroControlePncp`, `numeroControle` ou `id`); itens sem identificador são contabilizados em `records_ignored`.
  - Gera `source_url` rastreável (`buildPncpSourceUrl`: `${baseUrl}/v1/orgaos/${cnpj}/compras/${year}/${sequential}` quando há CNPJ, ano e sequencial, ou fallback para `${baseUrl}/v1/contratacoes/publicacao`) e faz upsert por `pncp_id` em `procurements` com `source_type = 'official'`, `collected_at` e `raw_payload`.
  - Cada execução é gravada em `sync_executions` com janela, início, fim, duração, páginas, contagens (`records_received`, `records_inserted`, `records_updated`, `records_ignored`), erros e `checkpoint` JSON.
  - A cada página gravada em transação SQLite, o `checkpoint` registra `{ windowStart, windowEnd, page, nextPage }`. Em caso de falha, o status é atualizado para `'falhou'`, o checkpoint salva `nextPage` com a página que falhou (`failed: true`) e a rota responde HTTP `502`.
  - Enviar `resume: true` em `POST /api/sync/pncp` busca o checkpoint mais recente de execução `'em execução'` ou `'falhou'` para a mesma janela (`window_start`, `window_end`) e retoma a partir de `nextPage` (ou `page`, mínimo 1).
- **Modo demonstração:** nenhuma amostra é criada automaticamente no modo padrão (`official`). Dados fictícios só são inseridos na tabela vazia quando `DEMO_MODE=true` (com `source_type = 'demo'`), e a interface identifica explicitamente o modo demonstrativo.

## Contrato configurável

A base padrão é `https://pncp.gov.br/api/consulta`. A operação inicial usa o endpoint de contratações por publicação com parâmetros `dataInicial`, `dataFinal`, `pagina`, `tamanhoPagina` e, opcionalmente, `codigoModalidadeContratacao`.

`PNCP_BASE_URL` permite configurar outra base compatível, mas não altera o contrato sem validação. Os campos da resposta são convertidos de forma tolerante a partir dos nomes documentados do PNCP.
