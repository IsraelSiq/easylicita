# Roteiro — Licita Intelligence

## Implementado em `main`

- Base React/Express e SQLite com dados de demonstração.
- Painel e radar com filtros locais, detalhes de contratações e itens, e CRM de oportunidades.
- Consulta de preços de exemplo com mínimo, máximo, média, mediana e desvio padrão.
- Simulação comercial e gravação dos resultados no SQLite.
- Rota de análise de texto via Gemini, dependente da chave do serviço.

## Futuro — não implementado

- Integração ao vivo com o PNCP, importação, sincronização e cache de dados oficiais.
- Catálogo normalizado de produtos, buscas salvas, favoritos persistentes e inteligência de fornecedores.
- Refinamento das regras financeiras, incluindo perfis tributários e ponto de equilíbrio.
- Autenticação, usuários e organizações, autorização e isolamento multiempresa. Não existe sequer um stub de autenticação hoje.
- Cobertura automatizada conforme o [plano de testes](TEST_PLAN.md).
