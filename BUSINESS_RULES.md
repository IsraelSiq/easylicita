# Business Rules (BUSINESS_RULES.md) - Licita Intelligence

## 1. Financial Viability Rules
- **Markup vs Margin**: Markup is applied as a percentage over total cost to reach the sale price (`Sale = Cost * (1 + Markup/100)`). Margin is the profit percentage over revenue (`Margin = (Revenue - Cost) / Revenue`).
- **Taxes**: Configurable per organization tax profile (Simples Nacional, Lucro Presumido, Lucro Real) affecting net calculations.
- **Break-Even**: Calculated factoring in fixed operational overhead divided by contribution margin per unit.

## 2. Data Integrity Rules
- Official procurement records must preserve their original `pncp_id` and raw payload for auditing.
- Internal pipeline status changes (e.g. "Participating" vs "Won") do not alter official public procurement statuses.
