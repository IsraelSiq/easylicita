# Arquitetura — Licita Intelligence

## Implementado

A aplicação roda em um único processo. O Express expõe a API JSON e usa o Vite como middleware em desenvolvimento. O código configura o Express para servir a SPA a partir de `dist/` em modo de produção; veja a [limitação de inicialização](DEPLOYMENT.md).

- **Frontend:** React 19, TypeScript, Tailwind CSS 4, Vite e ícones de `lucide-react`. O painel usa componentes React estilizados com Tailwind, sem Recharts (que não consta do manifesto nem do lockfile).
- **Backend:** Node.js, TypeScript e Express. `server.ts` abre o SQLite local por meio de `better-sqlite3` (veja o [esquema](DATABASE.md)).
- **IA:** `POST /api/ai/analyze-edital` chama `ai.interactions.create` com o SDK `@google/genai`. O único modelo configurado no código é `gemini-helium`. A rota envia texto, não arquivos, e não busca o edital no PNCP.

| Método e rota | Comportamento |
| --- | --- |
| `GET /api/stats` | Agrega contratações e observações de preço locais. |
| `GET /api/procurements` | Lista contratações locais por publicação decrescente. A interface oferece filtros `q` (objeto ou órgão), `uf` e `status`; a API também aceita `modality`, `min_value` e `max_value`. |
| `GET /api/procurements/:id` | Retorna contratação, itens e dados de acompanhamento; responde 404 se a contratação não existir. |
| `GET /api/products/search` | Busca observações locais por nome ou categoria (`q`) e calcula estatísticas dos preços unitários encontrados. |
| `GET /api/viability` e `POST /api/viability` | Listam simulações salvas e calculam/gravam uma nova simulação, respectivamente. |
| `GET /api/tracking` e `POST /api/tracking` | Listam dados de acompanhamento e inserem ou atualizam um registro, respectivamente. |
| `POST /api/ai/analyze-edital` | Envia o texto recebido ao Gemini e retorna a resposta processada. |

## Futuro

O adaptador do PNCP e a arquitetura multiempresa dependem de trabalho futuro; não fazem parte da arquitetura em execução. Consulte o [roteiro](ROADMAP.md).
