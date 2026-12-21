# Integração com o PNCP — Licita Intelligence

## Comportamento atual

O backend possui um adaptador inicial da API de consulta do PNCP.

- `POST /api/sync/pncp` consulta contratações por publicação em janelas de datas.
- Paginação, timeout, retry com backoff e falhas HTTP são tratados.
- Identificadores oficiais, URL de origem e payload bruto são persistidos.
- Cada execução é registrada em `sync_executions` com início, fim, páginas e contagens.
- `GET /api/sync/status` retorna a execução mais recente e o histórico.
- O adaptador usa retry com backoff em 429/5xx e timeout de 20 segundos.
- A resposta aceita `data`, `content` ou uma lista no nível raiz; `data` que não seja lista é tratado como schema drift.
- O checkpoint da execução registra a página concluída e permite retomar com `resume: true`.
- Nenhuma amostra é criada automaticamente em produção.

Dados fictícios existem apenas quando `DEMO_MODE=true`. Nesse modo, a interface identifica explicitamente que os registros são demonstrativos.

## Contrato configurável

A base padrão é `https://pncp.gov.br/api/consulta`. A operação inicial usa o endpoint de contratações por publicação com parâmetros `dataInicial`, `dataFinal`, `pagina`, `tamanhoPagina` e, opcionalmente, `codigoModalidadeContratacao`.

`PNCP_BASE_URL` permite configurar outra base compatível, mas não altera o contrato sem validação. Os campos da resposta são convertidos de forma tolerante a partir dos nomes documentados do PNCP.
