# Integração com o PNCP — Licita Intelligence

## Comportamento atual: dados locais de demonstração

Não há requisições à API do Portal Nacional de Contratações Públicas, adaptador, proxy ao vivo, cache de respostas oficiais ou rotina de sincronização.

- Se `procurements` estiver vazia na inicialização, `server.ts` carrega cinco contratações de exemplo, seis itens e seis observações de preço definidos no próprio código. O `raw_payload` é o JSON da amostra, não uma resposta do PNCP.
- O painel, o radar e os detalhes consultam contratações no SQLite; a busca de preços consulta as observações locais. Essas amostras não comprovam a origem oficial dos registros nem a atualidade das oportunidades.
- O botão **Sincronizar PNCP** só consulta de novo `GET /api/stats` e `GET /api/procurements` e exibe uma mensagem de sincronização. O campo `lastSync` é gerado ao responder `/api/stats`, e não mede uma sincronização externa.

## Futuro

Consultar a [documentação oficial da API de consulta do PNCP](https://pncp.gov.br/api/consulta/swagger-ui/index.html) para definir o adaptador, a ingestão de contratações e itens, a atualização local e a rastreabilidade até a fonte. Esses fluxos não existem hoje.
