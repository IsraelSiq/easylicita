# Plano de testes — Licita Intelligence

## Estado atual

`package.json` define `"test": "tsx --test tests/*.test.ts"` (executável via `bun run test`), usando o runner nativo `node:test` e `node:assert/strict`, além de `"lint": "tsc --noEmit"`.

Os testes unitários implementados em `main` cobrem:

- `tests/auth.test.ts`: hash e verificação de senha com `scrypt` sem persistir texto puro, rejeição de senhas com menos de 8 caracteres e geração de tokens de sessão opacos (`base64url`, 43 caracteres, distintos entre chamadas).
- `tests/financial.test.ts`: cálculo de tributos e margem líquida sobre a receita em `calculateViability`, aceitação de custos zero e rejeição de quantidade zero ou percentuais inválidos.
- `tests/pncp.test.ts`: extração de identificador oficial (`extractPncpId`), construção de URL rastreável (`buildPncpSourceUrl`), retry com backoff exponencial em HTTP `429`, rejeição em falhas HTTP (`503`) e detecção de schema drift quando `data` não é lista.

## Cobertura planejada — ainda não implementada

1. **API e SQLite (integração):** verificar cadastro/login/logout, expiração de sessão, isolamento multiempresa em `/api/viability` e `/api/tracking`, autorização `owner`/`admin` em `/api/sync/pncp` e `/api/ai/analyze-edital`, carga de `DEMO_MODE=true` vs modo oficial, filtros do radar, contratação inexistente (`404`), retomada de sincronização com `resume: true` e busca de preços sem resultados.
2. **Interface (E2E):** testar fluxo de login/cadastro, filtros do radar, troca de abas, favoritos em memória e interação com simulador e CRM.
3. **Gemini:** verificar o erro (`400`) quando não há `GEMINI_API_KEY` e o tratamento de respostas da integração com o SDK simulado.
4. **CI:** configurar execução automática de `lint`, `test` e `build` em pull requests.
