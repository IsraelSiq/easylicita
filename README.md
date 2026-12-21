# LICITA INTELLIGENCE

Protótipo de inteligência comercial para compras públicas e licitações no Brasil.

## O que está implementado em `main`

O painel, o radar e as consultas de preços usam dados de demonstração gravados em um SQLite local. **Não há consulta ao vivo ao PNCP, autenticação ou isolamento entre organizações.**

- **Painel e radar:** indicadores e filtros sobre contratações locais; detalhes com órgão, datas, valores e itens. Favoritos ficam na memória da interface e não são salvos no banco.
- **Produtos e preços:** busca por produto ou categoria e cálculo de mínimo, máximo, média, mediana e desvio padrão sobre as observações locais.
- **Viabilidade comercial:** estima custo, preço e lucro conforme as entradas de aquisição, quantidade, frete, tributos, custos operacionais e margem desejada. O resultado é salvo no SQLite.
- **CRM:** acompanhamento de oportunidades com status, notas e responsável, persistidos no SQLite.
- **Licita AI:** a rota de análise envia texto ao Gemini; pela interface atual, o texto enviado é a descrição da contratação. Não há busca ou leitura de anexos oficiais.

## O que está planejado

Integração com o PNCP e rastreabilidade até fontes oficiais, normalização de produtos, buscas salvas, favoritos persistentes, inteligência de fornecedores e uso multiempresa com autenticação e autorização. Veja o [roteiro](docs/ROADMAP.md).

## Execução local

1. Tenha Bun (para instalar a partir de `bun.lock`) e Node.js 22.12 ou superior, conforme as dependências travadas.
2. Instale as dependências com `bun install --frozen-lockfile`.
3. Se for usar a análise com Gemini, forneça `GEMINI_API_KEY` no ambiente do processo. A chave não é necessária para as telas que usam dados locais.
4. Execute `bun run dev` e acesse <http://localhost:3000> (ou a porta definida em `PORT`).

## Documentação

- [Arquitetura e rotas](docs/ARCHITECTURE.md) · [Banco de dados](docs/DATABASE.md) · [PNCP](docs/PNCP_INTEGRATION.md)
- [Escopo do produto](docs/PRODUCT_SPEC.md) · [Regras de negócio](docs/BUSINESS_RULES.md) · [Roteiro](docs/ROADMAP.md)
- [Execução e implantação](docs/DEPLOYMENT.md) · [Segurança](docs/SECURITY.md) · [Plano de testes](docs/TEST_PLAN.md) · [Histórico](docs/CHANGELOG.md)
