# Regras de negócio — Licita Intelligence

## Implementado

- **Custo total:** custo de aquisição unitário × quantidade + frete + custos operacionais.
- **Preço de venda sugerido:** custo total dividido por `(1 - tributos/100) × (1 - margem desejada/100)`. Se o denominador não for positivo, o servidor usa custo total × 1,3. O preço unitário é o preço de venda total dividido pela quantidade.
- **Lucro exibido:** preço de venda total menos o custo total, sem deduzir os tributos separadamente. Não representa lucro líquido. As entradas numéricas são convertidas com `Number`; valores falsos após a conversão usam padrões, inclusive quantidade 1 e margem 15% quando se envia zero.
- **Acompanhamento:** mudar o status no CRM não altera o status da contratação. A interface oferece Nova, Em Análise, Aprovada, Participando, Vencida e Perdida; a API não limita a entrada a essas opções.

## Futuro

Perfis tributários por organização, cálculo separado de markup e ponto de equilíbrio não estão implementados. A preservação de respostas oficiais para auditoria depende da [integração com o PNCP](PNCP_INTEGRATION.md); o `raw_payload` atual guarda o JSON da amostra local.
