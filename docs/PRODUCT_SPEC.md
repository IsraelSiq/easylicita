# Especificação do produto — Licita Intelligence

## Visão e público-alvo

A proposta é apoiar fornecedores, equipes de licitações e analistas na busca de oportunidades, na comparação de preços públicos e na avaliação de viabilidade comercial.

## Protótipo atual

O protótipo em `main` permite sincronizar contratações por publicação do PNCP (ou explorar dados de exemplo com `DEMO_MODE=true`), autenticar usuários por organização, consultar observações locais de preços, simular viabilidade comercial, acompanhar oportunidades no CRM e solicitar análise de texto via Gemini. Consulte o [README](../README.md) para o escopo detalhado.

## Requisitos futuros

- Cobertura nacional ampliada de contratações federais, estaduais e municipais (incluindo itens detalhados, contratos, atas e fontes complementares), com rastreabilidade a fontes oficiais.
- Normalização de produtos, buscas salvas, favoritos persistentes e inteligência de fornecedores.
- Evolução do simulador para suportar perfis tributários por organização e cenários comparativos além do preço mínimo atual.
- Convites, gestão de membros, troca de papéis e múltiplas organizações por usuário sobre a base de autenticação já implementada.
