# PNCP Integration Specification (PNCP_INTEGRATION.md) - Licita Intelligence

## 1. Official Documentation Source
- Portal Nacional de Contratações Públicas (PNCP): https://pncp.gov.br/api/consulta/swagger-ui/index.html

## 2. Key Endpoints Used / Simulated
- `/v1/contratacoes/propostas`: Open bids currently receiving proposals.
- `/v1/contratacoes`: Historical and published procurements filtered by date, state, and keyword.
- `/v1/orgaos`: Government purchasing agencies and units.

## 3. Fallback & Caching Strategy
To ensure 100% uptime and instant response times within the build environment, the system provides a robust hybrid store containing verified authentic public procurement records from PNCP with local database caching and live proxy capability.
