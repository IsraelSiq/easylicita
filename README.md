# Licita Intelligence

**Inteligência comercial para compras públicas e licitações no Brasil.**

O Licita Intelligence é uma plataforma em desenvolvimento para transformar dados públicos de contratações em informação útil para decisões comerciais. A proposta vai além de localizar editais: queremos ajudar empresas a responder **se vale a pena participar, quanto podem ofertar, quais são os custos envolvidos e onde estão os riscos**.

> **Estado atual:** a branch `main` já conta com integração inicial à API de consulta do PNCP, autenticação por sessão HTTP-only com isolamento básico por organização, separação entre dados oficiais e demonstração (`DEMO_MODE=true`) e testes unitários iniciais, mas ainda opera como protótipo sobre SQLite local (`licita.db`). Não use registros criados em `DEMO_MODE=true` como oportunidades reais nem como referência comercial.

## Visão do produto

A plataforma está sendo planejada para reunir:

- **Radar nacional de oportunidades:** busca de contratações por objeto, item, órgão, localidade, modalidade, situação, valor e prazo.
- **Detalhamento da contratação:** órgão comprador, objeto, itens, quantidades, unidades, datas, documentos, alterações e links oficiais.
- **Inteligência de preços:** histórico de preços de itens, comparações regionais, estatísticas robustas e referências rastreáveis.
- **Análise de aderência comercial:** perfil da empresa, produtos e serviços atendidos, regiões, CNAEs e pontuação explicável de compatibilidade com oportunidades.
- **Simulador de viabilidade:** custos de aquisição, frete, tributos informados pelo usuário, despesas operacionais, preço mínimo, margem e cenários.
- **Gestão de oportunidades:** favoritos persistentes, pipeline Kanban, responsáveis, comentários, notas e histórico de decisões.
- **Alertas:** novas oportunidades compatíveis, prazos, retificações, suspensões e atualizações relevantes.
- **Leitura inteligente de editais:** extração de requisitos e condições com referências ao documento, página e trecho de origem.
- **Inteligência de fornecedores e riscos:** histórico disponível, concentração, padrões de preço e sinais que mereçam revisão humana.

Essas capacidades serão entregues gradualmente. A presença de um módulo nesta visão não significa que ele já esteja implementado.

## O que existe hoje

Na branch `main`, o projeto contém:

- Frontend em React 19, TypeScript, Tailwind CSS 4 e Vite.
- Backend Node.js/TypeScript com Express.
- Banco SQLite local usando `better-sqlite3`.
- Autenticação por e-mail/senha (`scrypt`), sessões opacas em cookie HTTP-only (`licita_session`), papéis (`owner`, `admin`, `member`) e isolamento por organização nas simulações e no CRM.
- Painel e radar que distinguem dados oficiais de registros locais de demonstração (`DEMO_MODE=true`).
- Sincronização inicial do PNCP por publicação (`POST /api/sync/pncp`, `GET /api/sync/status`), com paginação, timeout, retry com backoff exponencial, checkpoint/retomada e histórico em `sync_executions`.
- Busca local de observações de preços e estatísticas descritivas.
- Simulador de viabilidade (`src/financial.ts`) com tributos e margem líquida sobre a receita, lucro bruto/líquido separados, preço mínimo e persistência local por organização.
- Acompanhamento de oportunidades (CRM) no SQLite, isolado por organização.
- Rota de análise de texto com Gemini (`POST /api/ai/analyze-edital`), restrita a `owner`/`admin` e dependente de `GEMINI_API_KEY`.
- Testes unitários iniciais (`bun run test`) para autenticação, viabilidade financeira e adaptador PNCP (`tests/{auth,financial,pncp}.test.ts`).

### Limitações conhecidas

- **PNCP:** existe uma integração inicial por publicação; backfill, atualização incremental e consulta detalhada ainda precisam de cobertura mais ampla.
- **Dados:** registros demonstrativos só são criados com `DEMO_MODE=true` e são identificados pela interface.
- **Autenticação:** existe cadastro, login e sessão HTTP-only; convites e gestão avançada ainda não existem.
- **Multiempresa:** simulações e acompanhamento são isolados pela organização da sessão; gestão completa de membros ainda está pendente.
- **Favoritos:** o estado atual dos favoritos não é persistido.
- **Documentos:** a análise com Gemini recebe texto; não implementa ainda download, leitura ou extração de anexos oficiais.
- **Financeiro:** o simulador (`src/financial.ts`) já calcula tributos e margem líquida sobre a receita com testes unitários iniciais (`tests/financial.test.ts`), mas os tributos são hipóteses informadas pelo usuário; não há perfis tributários nem garantia de viabilidade fiscal.
- **Banco:** PostgreSQL, migrations versionadas e infraestrutura de produção ainda não estão implementados.

Consulte a documentação técnica para o retrato detalhado da implementação atual.

## Fontes de dados planejadas

A integração será feita por adaptadores independentes, mantendo a origem e a rastreabilidade de cada registro.

1. **PNCP:** fonte central para contratações públicas, contratos, atas e demais informações disponíveis na API de consulta.
2. **Compras.gov.br e dados abertos federais:** fontes complementares para ampliar cobertura e histórico de compras, preços, fornecedores e catálogos.
3. **Outras fontes oficiais:** poderão ser adicionadas após avaliação de disponibilidade, qualidade, licenças e compatibilidade dos dados.

Referências oficiais:

- [API de consulta do PNCP (Swagger)](https://pncp.gov.br/api/consulta/swagger-ui/index.html)
- [Portal de dados abertos do PNCP](https://www.gov.br/pncp/pt-br/acesso-a-informacao/dados-abertos)
- [Dados Abertos de Compras Governamentais](https://www.gov.br/compras/pt-br/acesso-a-informacao/dados-abertos)

### Princípios de qualidade dos dados

- Preservar identificadores, origem, datas de publicação/coleta e links para a fonte.
- Manter payloads originais quando tecnicamente possível, permitindo auditoria e reprocessamento.
- Diferenciar preço estimado, preço adjudicado/homologado, preço contratado e preço registrado em ata.
- Não declarar produtos equivalentes apenas porque suas descrições são parecidas.
- Comparar unidades, embalagens, quantidades e especificações compatíveis.
- Exibir tamanho da amostra, período, origem e limitações de cada benchmark.
- Não transformar ausência de informação em uma conclusão.
- Sinalizar anomalias para análise humana, sem fazer acusações automáticas de fraude ou irregularidade.

## Tecnologias e direção arquitetural

### Implementação atual

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- Node.js + Express
- SQLite + better-sqlite3
- Google Gemini via SDK `@google/genai`

### Direção planejada

A evolução deverá priorizar uma arquitetura modular e simples de operar, evitando complexidade prematura:

- PostgreSQL como banco relacional principal.
- Migrations versionadas e integridade referencial.
- Adaptadores separados por fonte de dados.
- Pipeline incremental, idempotente e auditável.
- Backend responsável por autenticação, autorização e regras de negócio.
- Dados públicos compartilhados; dados privados de análises, custos, cotações, alertas e acompanhamento isolados por organização.
- Docker para desenvolvimento e implantação reproduzível.
- Testes automatizados e CI antes de ampliar funcionalidades críticas.

A direção planejada não deve ser confundida com a stack já implantada. Mudanças de arquitetura devem ser documentadas e justificadas.

## Executar localmente

### Requisitos

- Node.js 22.12 ou superior.
- Bun, para instalação reproduzível a partir do `bun.lock`.

### Instalação

```bash
bun install --frozen-lockfile
```

### Configuração opcional da IA

Para habilitar a rota de análise de texto com Gemini, configure a variável de ambiente `GEMINI_API_KEY` no processo que executará o servidor.

A chave não é necessária para abrir as telas que usam os dados locais de demonstração. Nunca publique chaves ou credenciais no repositório.

Para habilitar apenas uma demonstração local sem produzir dados oficiais, configure `DEMO_MODE=true`. O modo padrão não cria registros fictícios.

### Desenvolvimento

```bash
bun run dev
```

Acesse [http://localhost:3000](http://localhost:3000), ou a porta definida pela variável `PORT`.

### Verificações

```bash
bun run lint
bun run test
bun run build
```

`bun run lint` verifica tipos (`tsc --noEmit`), `bun run test` executa os testes unitários em `tests/*.test.ts` (`tsx --test tests/*.test.ts`) e `bun run build` gera o build da aplicação. Testes de integração (API/SQLite) e E2E ainda não estão implementados.

## Roteiro de desenvolvimento

O trabalho está organizado em etapas. A ordem abaixo é uma orientação de execução, sujeita a revisão conforme dependências técnicas e validações.

| Etapa | Objetivo |
|---|---|
| 1. Fundação confiável | Distinguir dados de demonstração e oficiais, corrigir indicadores e revisar regras financeiras. |
| 2. Dados e persistência | PostgreSQL, migrations, integração PNCP e pipeline de ingestão auditável. |
| 3. Segurança | Autenticação, organizações, papéis e isolamento multi-tenant. |
| 4. Inteligência comercial | Fontes complementares, catálogo normalizado, equivalência técnica e histórico de preços. |
| 5. Operação | Perfil comercial, score de aderência, Kanban, favoritos persistentes e alertas. |
| 6. Documentos e IA | Leitura de editais, extração estruturada e evidências verificáveis. |
| 7. Inteligência avançada | Riscos, anomalias, fornecedores, contratos, atas, PCA e relatórios. |
| 8. Qualidade e operação | Testes, CI, observabilidade, hardening e implantação. |

### Issues e acompanhamento

As tarefas técnicas, critérios de aceite e prioridades são acompanhados no GitHub:

- [Todas as issues do projeto](https://github.com/IsraelSiq/easylicita/issues)
- [#2 Dados demonstrativos e indicadores de sincronização](https://github.com/IsraelSiq/easylicita/issues/2)
- [#3 Integração real com o PNCP](https://github.com/IsraelSiq/easylicita/issues/3)
- [#4 Pipeline de ingestão](https://github.com/IsraelSiq/easylicita/issues/4)
- [#5 PostgreSQL e migrations](https://github.com/IsraelSiq/easylicita/issues/5)
- [#6 Autenticação e isolamento multiempresa](https://github.com/IsraelSiq/easylicita/issues/6)
- [#7 Fontes complementares](https://github.com/IsraelSiq/easylicita/issues/7)
- [#8 Normalização e equivalência técnica](https://github.com/IsraelSiq/easylicita/issues/8)
- [#9 Inteligência de preços](https://github.com/IsraelSiq/easylicita/issues/9)
- [#10 Perfil comercial e aderência](https://github.com/IsraelSiq/easylicita/issues/10)
- [#11 Pipeline Kanban](https://github.com/IsraelSiq/easylicita/issues/11)
- [#12 Alertas e notificações](https://github.com/IsraelSiq/easylicita/issues/12)
- [#13 Leitura inteligente de editais](https://github.com/IsraelSiq/easylicita/issues/13)
- [#14 Riscos e anomalias](https://github.com/IsraelSiq/easylicita/issues/14)
- [#15 Contratos, atas e PCA](https://github.com/IsraelSiq/easylicita/issues/15)
- [#16 Fórmula de viabilidade financeira](https://github.com/IsraelSiq/easylicita/issues/16)
- [#17 Exportações e relatórios](https://github.com/IsraelSiq/easylicita/issues/17)
- [#18 Testes, CI e observabilidade](https://github.com/IsraelSiq/easylicita/issues/18)

## Documentação técnica

- [Especificação do produto](docs/PRODUCT_SPEC.md)
- [Arquitetura e rotas atuais](docs/ARCHITECTURE.md)
- [Modelo de dados atual](docs/DATABASE.md)
- [Integração PNCP e limitações atuais](docs/PNCP_INTEGRATION.md)
- [Regras de negócio](docs/BUSINESS_RULES.md)
- [Segurança](docs/SECURITY.md)
- [Plano de testes](docs/TEST_PLAN.md)
- [Roteiro detalhado](docs/ROADMAP.md)
- [Implantação](docs/DEPLOYMENT.md)
- [Histórico de alterações](docs/CHANGELOG.md)

## Projetos e referências para pesquisa

Alguns repositórios públicos serviram como inspiração para investigar abordagens e funcionalidades. Eles não são dependências do Licita Intelligence e não implicam cópia de código:

- [LicitTracker](https://github.com/luiscstro/licitacao-search) — fluxo de oportunidades, critérios de aderência e colaboração.
- [licitacoes-mcp](https://github.com/cYoren/licitacoes-mcp) — exploração de integrações e dados de compras públicas.
- [Licinexus MCP](https://github.com/Licinexus/licinexus-mcp) — classificação de itens, CNAE e inteligência de fornecedores.
- [Procurement Intelligence](https://github.com/mori-mkm/procurement-intelligence) — análise de gastos, benchmarks e anomalias.
- [Farol](https://github.com/luansievers/farol) — análise de riscos e documentos.
- [Licitarium](https://github.com/devtulio/licitarium-free) — histórico e análise estatística de preços.

Antes de reutilizar código, bibliotecas ou trechos desses projetos, verificar licença, atribuição e compatibilidade.

## Contribuição e fluxo de trabalho

1. Consulte as issues abertas e dependências antes de iniciar uma tarefa.
2. Trabalhe em uma branch específica para a issue.
3. Mantenha alterações focadas e documente decisões relevantes.
4. Execute lint, build e os testes disponíveis.
5. Abra um pull request com contexto, evidências de validação e referência à issue.
6. Não marque uma funcionalidade como concluída se estiver apenas representada na interface ou usando dados fictícios.

## Princípios do projeto

- Dados oficiais precisam ser rastreáveis até sua fonte.
- Demonstrações devem ser identificadas como demonstrações.
- Cálculos devem expor premissas e fórmulas.
- IA deve apresentar evidências e incertezas, nunca inventar informações ausentes.
- Segurança e isolamento de dados são requisitos de produto, não melhorias opcionais.
- A interface deve comunicar claramente o que está implementado, planejado ou indisponível.
