# Banco de dados — Licita Intelligence

## Esquema implementado

`server.ts` abre `licita.db` no diretório de trabalho, cria as tabelas da aplicação no SQLite ao iniciar e garante via `ensureColumn` as colunas de proveniência em `procurements` (`source_type`, `source_url`, `collected_at`):

| Tabela | Colunas | Restrições |
| --- | --- | --- |
| `procurements` | `id`, `pncp_id`, `agency_name`, `agency_cnpj`, `uasg`, `unit_name`, `uf`, `municipality`, `modality`, `object_description`, `estimated_value`, `status`, `publication_date`, `proposal_deadline`, `raw_payload`, `source_type`, `source_url`, `collected_at` | `pncp_id` único; `source_type` `NOT NULL DEFAULT 'official'`. |
| `procurement_items` | `id`, `procurement_id`, `item_number`, `description`, `quantity`, `unit_of_measure`, `estimated_unit_price`, `estimated_total_price` | `procurement_id` referencia `procurements.id`. |
| `price_observations` | `id`, `product_name`, `category`, `unit_price`, `quantity`, `agency_name`, `uf`, `date`, `supplier_name` | — |
| `viability_analyses` | `id`, `organization_id`, `product_name`, `acquisition_cost`, `quantity`, `freight`, `taxes_pct`, `operational_costs`, `desired_margin_pct`, `calculated_total_cost`, `calculated_sale_price`, `calculated_profit`, `created_at` | Sem campo `user_id`; `calculated_profit` persiste o lucro líquido (`netProfit`). |
| `opportunity_tracking` | `id`, `organization_id`, `procurement_id`, `internal_status`, `notes`, `assigned_to`, `updated_at` | Par `(organization_id, procurement_id)` único. |
| `sync_executions` | `id`, `source`, `mode`, `status`, `window_start`, `window_end`, `started_at`, `finished_at`, `duration_ms`, `pages`, `records_received`, `records_inserted`, `records_updated`, `records_ignored`, `errors`, `checkpoint` | `source`, `mode`, `status` e `started_at` `NOT NULL`; contadores numéricos com `NOT NULL DEFAULT 0`. |
| `organizations` | `id`, `name`, `created_at` | Chave primária textual UUID; `name` e `created_at` `NOT NULL`. |
| `users` | `id`, `email`, `name`, `password_salt`, `password_digest`, `created_at` | `email` `NOT NULL UNIQUE`; demais campos `NOT NULL`. |
| `organization_memberships` | `organization_id`, `user_id`, `role`, `created_at` | `PRIMARY KEY (organization_id, user_id)`; `role` restrito a `owner`, `admin` ou `member`; chaves estrangeiras para `organizations(id)` e `users(id)`. |
| `sessions` | `id`, `user_id`, `organization_id`, `token_hash`, `expires_at`, `created_at` | `token_hash` `NOT NULL UNIQUE` (hash SHA-256 do token opaco); chaves estrangeiras para `users(id)` e `organizations(id)`. |

Ao inicializar, `server.ts` também marca como `source_type = 'demo'` eventuais registros legados em `procurements` com `source_type IS NULL` ou com `source_url IS NULL AND pncp_id LIKE '%-1-%'`. O [seed local](PNCP_INTEGRATION.md) só é criado quando `DEMO_MODE=true` e `procurements` está vazia. Não há migrações versionadas ou suporte a PostgreSQL no código atual.

## Planejado, não criado pelo servidor

- `normalized_products`, para um catálogo normalizado.
- `saved_searches` e persistência de favoritos. Os favoritos atuais existem apenas no estado da interface.

Os dados privados (`viability_analyses` e `opportunity_tracking`) são vinculados pela sessão à organização ativa e não confiam em `organization_id` enviado pelo cliente.
