# LICITA INTELLIGENCE

Plataforma Nacional de Inteligência de Compras Públicas e Licitações no Brasil.

## Visão Geral

O **Licita Intelligence** transforma dados públicos dispersos (especialmente do PNCP - Portal Nacional de Contratações Públicas) em inteligência comercial acionável. A plataforma auxilia empresas a identificar oportunidades, analisar o histórico de preços de produtos, simular custos e margens de lucro, monitorar órgãos públicos e gerenciar o pipeline comercial de licitações.

## Principais Módulos

1. **Dashboard Executivo**: Indicadores macroeconômicos de compras, volume financeiro, distribuição geográfica, categorias e principais órgãos compradores.
2. **Radar de Oportunidades**: Pesquisa avançada de licitações em andamento com filtros multicritério, salvamento de buscas e favoritos.
3. **Detalhes da Contratação**: Visualização profunda de editais, itens, quantidades, valores estimados e anexos oficiais.
4. **Inteligência de Produtos e Preços**: Histórico estatístico de preços praticados pelo governo (mínimo, máximo, média, mediana, desvio padrão) com normalização de itens.
5. **Análise de Viabilidade Comercial**: Simulador financeiro completo calculando custos, frete, impostos, margens e ponto de equilíbrio.
6. **Gestão de Oportunidades**: Pipeline interno de acompanhamento de editais (Nova, Em Análise, Aprovada, Participada, Vencida, Perdida).
7. **Inteligência de Fornecedores**: Análise de concorrentes e fornecedores vencedores no setor público.
8. **Assistente IA (Licita AI)**: Análise inteligente de editais e extração de exigências via Gemini.

## Configuração e Execução

1. Certifique-se de ter Node.js 18+ instalado.
2. Instale as dependências:
   ```bash
   npm install
   ```
3. Configure as variáveis de ambiente em `.env` (baseado em `.env.example`), incluindo `GEMINI_API_KEY`.
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
5. Acesse `http://localhost:3000`.
