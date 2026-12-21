# Banco de dados — Licita Intelligence

## Esquema implementado

`server.ts` abre `licita.db` no diretório de trabalho e cria as tabelas da aplicação no SQLite ao iniciar:

| Tabela | Colunas | Restrições |
| --- | --- | --- |
| `procurements` | `id`, `pncp_id`, `agency_name`, `agency_cnpj`, `uasg`, `unit_name`, `uf`, `municipality`, `modality`, `object_description`, `estimated_value`, `status`, `publication_date`, `proposal_deadline`, `raw_payload` | `pncp_id` único. |
| `procurement_items` | `id`, `procurement_id`, `item_number`, `description`, `quantity`, `unit_of_measure`, `estimated_unit_price`, `estimated_total_price` | `procurement_id` referencia `procurements.id`. |
| `price_observations` | `id`, `product_name`, `category`, `unit_price`, `quantity`, `agency_name`, `uf`, `date`, `supplier_name` | — |
| `viability_analyses` | `id`, `organization_id`, `product_name`, `acquisition_cost`, `quantity`, `freight`, `taxes_pct`, `operational_costs`, `desired_margin_pct`, `calculated_total_cost`, `calculated_sale_price`, `calculated_profit`, `created_at` | Sem campo `user_id`. |
| `opportunity_tracking` | `id`, `organization_id`, `procurement_id`, `internal_status`, `notes`, `assigned_to`, `updated_at` | Par `(organization_id, procurement_id)` único. |
| `organizations` | `id`, `name`, `created_at` | Chave primária textual UUID. |
| `users` | `id`, `email`, `name`, `password_salt`, `password_digest`, `created_at` | `email` único. |
| `organization_memberships` | `organization_id`, `user_id`, `role`, `created_at` | Papel restrito a `owner`, `admin` ou `member`. |
| `sessions` | `id`, `user_id`, `organization_id`, `token_hash`, `expires_at`, `created_at` | Token opaco armazenado apenas como hash. |

O [seed local](PNCP_INTEGRATION.md) só é criado com `DEMO_MODE=true`. Não há migrações versionadas ou suporte a PostgreSQL no código atual.

## Planejado, não criado pelo servidor

- `normalized_products`, para um catálogo normalizado.
- `saved_searches` e persistência de favoritos. Os favoritos atuais existem apenas no estado da interface.

Os dados privados são vinculados pela sessão à organização ativa e não confiam em `organization_id` enviado pelo cliente.
