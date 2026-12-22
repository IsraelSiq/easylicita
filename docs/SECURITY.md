# Segurança — Licita Intelligence

## Comportamento atual

- Cadastro (`POST /api/auth/register`) cria organização, usuário e vínculo `owner` em uma transação local no SQLite.
- Login (`POST /api/auth/login`) valida credenciais e cria uma sessão opaca de 32 bytes (`base64url`, validade de 7 dias), persistida na tabela `sessions` apenas como hash SHA-256 (`token_hash`) e enviada no cookie `licita_session` com `HttpOnly`, `SameSite=Lax` e `Secure` quando `NODE_ENV=production`.
- Logout (`POST /api/auth/logout`) remove o registro correspondente em `sessions` e limpa o cookie.
- Senhas exigem no mínimo 8 caracteres e usam `scrypt` com salt aleatório de 16 bytes e comparação em tempo constante (`timingSafeEqual` em `src/auth.ts`); a senha em texto puro não é persistida.
- Rotas privadas (`GET /api/auth/me`, `GET /api/sync/status`, `GET/POST /api/viability`, `GET/POST /api/tracking`) exigem autenticação (`401` sem sessão) e derivam `organizationId` e `role` no servidor a partir da sessão.
- `organization_id` enviado pelo cliente não é aceito em leituras ou gravações privadas.
- Rotas operacionais/custosas (`POST /api/sync/pncp` e `POST /api/ai/analyze-edital`) exigem autenticação e papel `owner` ou `admin` (`403` para outros papéis).
- Dados públicos (`GET /api/stats`, `GET /api/procurements`, `GET /api/procurements/:id`, `GET /api/products/search`) permanecem acessíveis sem autenticação; em `GET /api/procurements/:id`, o registro de `opportunity_tracking` só é consultado quando há sessão válida e sempre filtrado pelo `organization_id` da sessão.
- A chamada ao Gemini sai do servidor, que lê `process.env.GEMINI_API_KEY`; o navegador não recebe a chave nessa rota.

## Papéis

| Papel | Uso atual |
|---|---|
| `owner` | Atribuído no cadastro da organização; autorizado em rotas autenticadas e em `POST /api/sync/pncp` e `POST /api/ai/analyze-edital`. |
| `admin` | Aceito por `requireRole('owner', 'admin')` em `POST /api/sync/pncp` e `POST /api/ai/analyze-edital`; ainda não há fluxo de atribuição na API. |
| `member` | Aceito em rotas autenticadas de organização, mas bloqueado (`403`) em `POST /api/sync/pncp` e `POST /api/ai/analyze-edital`; ainda não há fluxo de convite na API. |

## Riscos conhecidos

- Convites, troca de papel e múltiplas organizações por usuário ainda não foram implementados.
- Sessões são persistidas no SQLite e precisam migrar com a persistência principal para PostgreSQL.
