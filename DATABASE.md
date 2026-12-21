# Database Specification (DATABASE.md) - Licita Intelligence

## Relational Schema (SQLite / PostgreSQL compatible)

1. **organizations**: Multi-tenant organizations.
2. **users**: System users linked to organizations.
3. **procurements**: Cached and imported procurements from PNCP and open data.
   - fields: id, pncp_id, agency_name, agency_cnpj, uasg, unit_name, uf, municipality, modality, object_description, estimated_value, status, publication_date, proposal_deadline, raw_payload.
4. **procurement_items**: Individual items within each procurement.
   - fields: id, procurement_id, item_number, description, quantity, unit_of_measure, estimated_unit_price, estimated_total_price.
5. **normalized_products**: Catalog of standardized products for price intelligence.
6. **price_observations**: Historical price points extracted from awarded and estimated contracts.
7. **viability_analyses**: Commercial simulations saved by users.
   - fields: id, organization_id, user_id, product_name, acquisition_cost, quantity, freight, taxes_pct, operational_costs, desired_margin_pct, calculated_total_cost, calculated_sale_price, calculated_profit.
8. **opportunity_tracking**: CRM pipeline for procurement bids.
   - fields: id, organization_id, procurement_id, internal_status (new, analyzing, approved, participating, won, lost), notes, assigned_to.
9. **saved_searches & favorites**: User radar preferences.
