# Plano de testes — Licita Intelligence

## Estado atual

Não há arquivos de teste automatizado no repositório nem script `test` em `package.json`. O script `lint` executa apenas `tsc --noEmit`. O build e a verificação de tipos não substituem testes funcionais.

## Cobertura planejada — ainda não implementada

1. **Viabilidade:** conferir custo, preço sugerido e lucro, incluindo valores padrão e denominador não positivo. Cobrir ponto de equilíbrio e perfis tributários quando existirem.
2. **API e SQLite:** verificar carga inicial e nova inicialização, filtros do radar, contratação inexistente, busca de preços sem resultados, estatísticas e persistência.
3. **Interface:** testar filtros, troca de abas, favoritos em memória e interação com simulador e CRM.
4. **Gemini:** verificar o erro quando não há chave e as respostas da integração com o SDK simulado.
5. **Integração e segurança futuras:** testar parâmetros, respostas e falhas do adaptador do PNCP após sua implementação; testar autenticação e isolamento entre organizações quando esses controles existirem.
