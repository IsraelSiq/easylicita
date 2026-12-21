# Segurança — Licita Intelligence

## Comportamento atual

- O servidor Express não implementa login, sessão, autenticação nem autorização. As rotas da API não exigem identidade.
- `POST /api/viability` e `POST /api/tracking` aceitam `organization_id` do corpo da requisição e usam `org-default` quando o valor não é informado ou é falso. A interface não envia esse campo. Ele é um identificador de gravação, não uma credencial.
- `GET /api/viability` e `GET /api/tracking` não filtram pela organização. O detalhe da contratação consulta o acompanhamento apenas por `procurement_id`. A chave única do CRM por organização e contratação não garante isolamento entre organizações.
- As consultas com entradas externas usam parâmetros SQL. Há conversões numéricas e valores padrão no simulador, mas não há validação geral dos parâmetros e payloads por esquema.
- A chamada ao Gemini sai do servidor, que lê `process.env.GEMINI_API_KEY`; o navegador não recebe a chave nessa rota. Sem ela, a rota retorna 400. O texto da análise é enviado ao provedor externo.

## Futuro

Autenticação e autorização, associação a organizações no servidor, isolamento nas leituras e gravações e validação sistemática de entradas são requisitos antes de usar a aplicação com dados privados de múltiplas organizações.
