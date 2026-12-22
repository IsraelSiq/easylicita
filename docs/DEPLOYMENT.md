# Execução e implantação — Licita Intelligence

## Scripts existentes

Use Bun para instalar as dependências com o único lockfile do repositório (`bun.lock`) e Node.js 22.12 ou superior para executar os scripts. As versões travadas de Vite e `better-sqlite3` exigem, respectivamente, Node `^20.19.0 || >=22.12.0` e `>=22`. A opção `--target=node18` do empacotador não torna Node 18 compatível com essas dependências.

| Comando | O que o script faz |
| --- | --- |
| `bun install --frozen-lockfile` | Instala as dependências sem alterar o lockfile. |
| `bun run dev` | Executa `tsx server.ts`. |
| `bun run lint` | Executa `tsc --noEmit` (verificação de tipos). |
| `bun run test` | Executa `tsx --test tests/*.test.ts` (testes unitários de autenticação, viabilidade financeira e adaptador PNCP). |
| `bun run build` | Executa `vite build` e depois empacota `server.ts` com esbuild em `server.js`. |
| `NODE_ENV=production bun run start` | Executa `node server.js`; com `NODE_ENV=production`, o Express serve `dist/` em vez de inicializar o Vite como middleware. |
| `bun run clean` | Remove `dist/` e `server.js`. |

## Ambiente

- `PORT`: porta do servidor, `3000` por padrão.
- `DEMO_MODE`: quando definida como `true`, habilita a carga inicial de registros demonstrativos (`source_type = 'demo'`) se `procurements` estiver vazia; omitida ou `false` mantém o modo padrão `official` sem registros fictícios.
- `PNCP_BASE_URL`: URL base da API de consulta do PNCP (`https://pncp.gov.br/api/consulta` por padrão).
- `GEMINI_API_KEY`: lida no servidor e necessária só para a análise via Gemini. Injete a chave no ambiente do processo; não versione valores reais.
- `DISABLE_HMR=true`: o Vite desativa HMR e o monitoramento de arquivos na configuração de desenvolvimento.
- `APP_URL`: aparece em `.env.example`, mas a aplicação não a lê.

O processo precisa de acesso de escrita a `licita.db` no diretório de trabalho. Se o ambiente for descartável, preserve esse arquivo em armazenamento persistente para manter simulações e acompanhamentos.

O build gerou `dist/` e `server.js` na verificação com Node.js 22.24, mas o servidor empacotado falhou ao iniciar com `Dynamic require of "path" is not supported`. O script `start` existe, mas o fluxo de produção não está validado. Não há configuração de implantação versionada; não exponha este protótipo como serviço multiempresa (veja [Segurança](SECURITY.md)).
