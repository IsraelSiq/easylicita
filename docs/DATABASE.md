# Banco de dados — Licita Intelligence

## Esquema implementado

`server.ts` abre `licita.db` no diretório de trabalho e cria cinco tabelas no SQLite ao iniciar:

| Tabela | Colunas | Restrições |
| --- | --- | --- |
| `procurements` | `id`, `pncp_id`, `agency_name`, `agency_cnpj`, `uasg`, `unit_name`, `uf`, `municipality`, `modality`, `object_description`, `estimated_value`, `status`, `publication_date`, `proposal_deadline`, `raw_payload` | `pncp_id` único. |
| `procurement_items` | `id`, `procurement_id`, `item_number`, `description`, `quantity`, `unit_of_measure`, `estimated_unit_price`, `estimated_total_price` | `procurement_id` referencia `procurements.id`. |
| `price_observations` | `id`, `product_name`, `category`, `unit_price`, `quantity`, `agency_name`, `uf`, `date`, `supplier_name` | — |
| `viability_analyses` | `id`, `organization_id`, `product_name`, `acquisition_cost`, `quantity`, `freight`, `taxes_pct`, `operational_costs`, `desired_margin_pct`, `calculated_total_cost`, `calculated_sale_price`, `calculated_profit`, `created_at` | Sem campo `user_id`. |
| `opportunity_tracking` | `id`, `organization_id`, `procurement_id`, `internal_status`, `notes`, `assigned_to`, `updated_at` | Par `(organization_id, procurement_id)` único. |

Todas têm `id` como chave primária inteira autoincrementável. O [seed local](PNCP_INTEGRATION.md) só é executado se `procurements` estiver vazia. Não há migrações versionadas ou suporte a PostgreSQL no código atual.

## Planejado, não criado pelo servidor

- `organizations` e `users`, para contas e organizações.
- `normalized_products`, para um catálogo normalizado.
- `saved_searches` e persistência de favoritos. Os favoritos atuais existem apenas no estado da interface.

O campo `organization_id` não referencia uma tabela de organizações nem garante [isolamento](SECURITY.md).
