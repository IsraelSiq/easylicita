# Regras de negócio — Licita Intelligence

## Implementado

O cálculo de viabilidade fica centralizado em `src/financial.ts` (`calculateViability`) e é utilizado por `POST /api/viability`:

- **Validação de entradas:** todos os valores numéricos devem ser finitos (`Number.isFinite`). Exige-se `quantity > 0`, `acquisitionCost >= 0`, `freight >= 0`, `operationalCosts >= 0`, `0 <= taxesPct < 100`, `0 <= desiredMarginPct < 100` e `1 - taxesPct/100 - desiredMarginPct/100 > 0` (tributos e margem desejada não podem somar 100% ou mais da receita). Entradas inválidas geram erro (HTTP `400` na API), sem substituição silenciosa por valores padrão nem fallback multiplicativo.
- **Custos diretos e operacionais (`fixedAndVariableCosts`):** `acquisitionCost × quantity + freight + operationalCosts`.
- **Preço de venda sugerido (`totalSalePrice`):** `fixedAndVariableCosts / (1 - taxesPct/100 - desiredMarginPct/100)`. O preço unitário (`unitSalePrice`) é `totalSalePrice / quantity`.
- **Tributos sobre a receita (`totalTaxes`):** `totalSalePrice × (taxesPct / 100)`.
- **Custo total (`totalCost`):** `fixedAndVariableCosts + totalTaxes`.
- **Lucro bruto (`grossProfit`) e margem bruta (`grossMarginPct`):** `grossProfit = totalSalePrice - totalAcquisition - freight - operationalCosts` (antes dos tributos sobre a receita), com `grossMarginPct = (grossProfit / totalSalePrice) × 100`.
- **Lucro líquido (`netProfit`) e margem líquida (`netMarginPct`):** `netProfit = grossProfit - totalTaxes`, com `netMarginPct = (netProfit / totalSalePrice) × 100`. Em `viability_analyses`, a coluna `calculated_profit` persiste `netProfit`.
- **Preço mínimo de venda (`minimumSalePrice`):** `fixedAndVariableCosts / (1 - taxesPct/100)`, correspondente ao ponto de equilíbrio com margem líquida igual a 0%.
- **Premissas explícitas (`assumptions`):** a resposta informa que os tributos são hipóteses do usuário, que a margem líquida desejada incide sobre a receita (não sobre o custo) e que os números são estimativas sem garantia de lucro, adjudicação ou viabilidade fiscal.
- **Acompanhamento (CRM):** mudar `internal_status` no CRM não altera o `status` da contratação em `procurements`, e cada registro é isolado por organização (`UNIQUE(organization_id, procurement_id)`). A interface oferece `Nova`, `Em Análise`, `Aprovada`, `Participando`, `Vencida` e `Perdida`; a API não limita o texto aceito a essas opções.
- **Preservação de payloads (`raw_payload`):** registros sincronizados via `POST /api/sync/pncp` armazenam o JSON original retornado pelo PNCP junto com `source_type = 'official'`, `source_url` e `collected_at`. Apenas registros criados em `DEMO_MODE=true` guardam o JSON da amostra local com `source_type = 'demo'`.

## Futuro

Perfis tributários por organização, regimes fiscais específicos e simulações comparativas de cenários ainda não estão implementados.
