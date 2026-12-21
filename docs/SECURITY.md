# Segurança — Licita Intelligence

## Comportamento atual

- Cadastro cria usuário, organização e papel `owner` em uma transação local.
- Login cria uma sessão opaca persistida, armazenada no navegador em cookie HTTP-only e SameSite=Lax.
- Senhas usam `scrypt` com salt aleatório; a senha em texto puro não é persistida.
- Rotas privadas exigem autenticação e derivam a organização do servidor a partir da sessão.
- `organization_id` enviado pelo cliente não é aceito em gravações privadas.
- Dados públicos oficiais permanecem acessíveis sem autenticação.
- A chamada ao Gemini sai do servidor, que lê `process.env.GEMINI_API_KEY`; o navegador não recebe a chave nessa rota.

## Papéis

| Papel | Uso atual |
|---|---|
| `owner` | Administrador da organização criada no cadastro |
| `admin` | Reservado para administração futura |
| `member` | Reservado para membros futuros |

## Riscos conhecidos

- Convites, troca de papel e múltiplas organizações por usuário ainda não foram implementados.
- Sessões são persistidas no SQLite e precisam migrar com a persistência principal para PostgreSQL.
