<div align="center">

# 🧪 AutoSaller — Suíte de Testes Automatizados (`dev-alt-tests`)

**Branch dedicada às entregas de Engenharia de Software:**
modelagem do sistema (Entrega 1) e testes automatizados com **Jest** e **Cypress** (Entrega 2).

</div>

> O README geral do projeto (escopo, cronograma, rubrica, fluxo de Git) foi preservado sem alterações em
> [`docs/README-projeto.md`](docs/README-projeto.md). **Ao mesclar esta branch em `dev`, restaure o README original**
> e mantenha este conteúdo em `docs/` (ou faça o merge sem este arquivo).

---

## Índice

1. [O que esta branch adiciona](#1-o-que-esta-branch-adiciona)
2. [Resultados atuais](#2-resultados-atuais)
3. [Como executar](#3-como-executar)
4. [Organização dos testes](#4-organização-dos-testes)
5. [Defeitos encontrados](#5-defeitos-encontrados)
6. [Decisões técnicas](#6-decisões-técnicas)
7. [Como manter a suíte](#7-como-manter-a-suíte)

---

## 1. O que esta branch adiciona

| Entrega | Conteúdo | Local |
|---|---|---|
| **Entrega 1** — Modelagem (10/11) | Casos de uso, arquitetura e estrutura de dados (DER, classes e dicionário), com diagramas em Mermaid | [`docs/entrega-1-modelagem/`](docs/entrega-1-modelagem/README.md) |
| **Entrega 2** — Backend | Jest + SWC: 242 testes unitários e de API HTTP | [`backend/test-jest/`](backend/test-jest) |
| **Entrega 2** — Frontend (unidade/componente) | Jest + jsdom + Vue Test Utils: 181 testes | [`frontend/test-jest/`](frontend/test-jest) |
| **Entrega 2** — Frontend (E2E) | Cypress 16: 42 cenários com API simulada + 3 de integração real (executados na máquina local) | [`frontend/cypress/`](frontend/cypress) |
| **Entrega 2** — Relatório | Cobertura, cenários, taxas de sucesso e defeitos | [`docs/entrega-2-testes/RELATORIO-DE-TESTES.md`](docs/entrega-2-testes/RELATORIO-DE-TESTES.md) |

O **código de produção não foi alterado**. As suítes que a `dev` mantém convivem com as novas:

| Ferramenta | Arquivos que executa | Configuração |
|---|---|---|
| Vitest (backend, da `dev`) | `backend/src/**/*.spec.ts` (hoje só `app.controller.spec.ts`) | `backend/vitest.config.ts` |
| **Jest (backend, novo)** | `backend/test-jest/**/*.test.ts` | `backend/jest.config.cjs` |
| Vitest (frontend, da `dev`) | `frontend/src/__tests__/*.spec.ts` (a `dev` removeu todos os arquivos) | `frontend/vitest.config.ts` (ignora `test-jest/` e `cypress/`) |
| **Jest (frontend, novo)** | `frontend/test-jest/**/*.test.ts` | `frontend/jest.config.cjs` |
| **Cypress (novo)** | `frontend/cypress/e2e/*.cy.ts` | `frontend/cypress.config.ts` |

### Atualização de 07/12/2026

A branch foi sincronizada com a `dev` @ `96309a9` (72 commits novos: auditoria, registro de venda pelo administrador, edição de usuários, relatórios de estoque e desempenho com CSV, migrations, seeds e Swagger). O que mudou nos testes:

- **Backend:** testes reescritos para a nova assinatura dos serviços (transações com auditoria, vendedor responsável × quem registrou, `filtrar()` no estoque); novos testes de `AuditoriaService`, edição de usuário, relatórios de estoque e desempenho, exportação CSV e novos DTOs (`LoginDto`, `IsCPF`).
- **Frontend:** novos testes das telas de registro de venda, aprovação de descontos, histórico de vendas, relatórios, auditoria e edição de usuário, além dos serviços de vendas, relatórios e auditoria.
- **Cypress:** novo spec `07-vendas-e-descontos.cy.ts`; corrigidos os dois testes que reprovaram na sua execução de novembro (ver [seção 2.3](#23-resultados-do-cypress-por-arquivo)).
- **Defeitos:** 6 dos 10 defeitos foram corrigidos pela equipe; 3 novos foram encontrados (ver [seção 5](#5-defeitos-encontrados)).

## 2. Resultados atuais

Jest: medição de 07/12/2026 sobre a `dev` @ `96309a9`, com Node.js 22. Cypress: execução de 07/12/2026 na máquina da equipe, com Cypress 16.2.1, Node.js 24.15.0 e Electron 146 (headless).

### 2.1 Resumo

| Suíte | Testes | Aprovados | Reprovados | Taxa de sucesso | Tempo |
|---|---:|---:|---:|---:|---:|
| Backend — Jest | 242 | 242 | 0 | **100%** | ≈ 4,2 s |
| Frontend — Jest | 181 | 181 | 0 | **100%** | ≈ 4,0 s |
| Frontend — Cypress (API simulada) | 42 | 38 | 4 | **90,5%** | ≈ 5 min 27 s |
| Frontend — Cypress (integração real, opcional) | 3 | 0 | 0 | — (3 pendentes) | < 1 s |

Dos testes Jest do backend, 6 documentam defeitos ainda abertos com `it.failing` (DEF-02, DEF-04 ×2, DEF-11, DEF-12, DEF-13). Eles aparecem como aprovados enquanto o defeito existir. No frontend, 1 teste registra o comportamento do DEF-10.

### 2.2 Cobertura de código (Jest)

| Suíte | Statements | Branches | Funções | Linhas |
|---|---:|---:|---:|---:|
| Backend | 97,95% (575/587) | 91,18% (207/227) | 90,75% (108/119) | 97,93% (569/581) |
| Frontend | 88,96% (2177/2447) | 84,81% (1977/2331) | 86,28% (453/525) | 91,64% (2040/2226) |

A meta mínima configurada no backend (`coverageThreshold`) é de 80% em statements, funções e linhas, e de 70% em branches. O frontend dobrou de tamanho na `dev` (de 1.291 para 2.447 statements); a cobertura caiu de 94% para 89% porque as telas novas são grandes, mas todas têm testes.

### 2.3 Resultados do Cypress por arquivo

**Execução de 07/11/2026** (antes da atualização): 36 testes, 31 aprovados, 2 reprovados e 3 pendentes.

Os dois reprovados tinham erro no próprio teste, e o tempo esgotado em `cy.screenshot()` era consequência disso:

- `01-login.cy.ts` (encerrar sessão): o teste usava `cy.go('back')`. Como o botão “Sair” faz `router.replace` para o login, voltar no histórico saía da aplicação para uma página em branco, e o Cypress travava ao tentar fotografá-la. Agora o teste reabre `/dashboard` e verifica que o login é exigido.
- `02-controle-de-acesso.cy.ts` (redirecionamento do visitante): o teste esperava `redirect=%2Fadmin%2Fclientes`, mas o Vue Router não codifica `/` na query (o endereço real é `/?redirect=/admin/clientes`). Agora o parâmetro é lido com `URLSearchParams`.

**Execução de 07/12/2026** (após a atualização): 45 testes, **38 aprovados, 4 reprovados e 3 pendentes**.

| Spec | Casos | Aprovados | Reprovados | Duração | Observação |
|---|---:|---:|---:|---:|---|
| `01-login.cy.ts` | 7 | 6 | 1 | 1 min 19 s | Reprovou “exibe o formulário de acesso”. O teste de encerrar sessão, corrigido, passou |
| `02-controle-de-acesso.cy.ts` | 10 | 10 | 0 | 5 s | Teste de redirecionamento corrigido e aprovado |
| `03-estoque.cy.ts` | 7 | 7 | 0 | 5 s | Filtro por ano aprovado (DEF-01 corrigido) |
| `04-cadastro-de-veiculo.cy.ts` | 4 | 4 | 0 | 6 s | |
| `05-clientes.cy.ts` | 4 | 4 | 0 | 5 s | |
| `06-responsividade.cy.ts` | 3 | 0 | 3 | 3 min 39 s | Os três tamanhos de tela reprovaram |
| `07-vendas-e-descontos.cy.ts` | 7 | 7 | 0 | 7 s | Spec novo, todo aprovado |
| `99-integracao-real.cy.ts` | 3 | 0 | 0 | < 1 s | 3 pendentes; execução sem `--expose REAL_API=true` |
| **Total** | **45** | **38** | **4** | **5 min 27 s** | 3 pendentes |

**Sobre os 4 reprovados.** Nos quatro casos o erro registrado foi `cy.screenshot()` excedendo 30 s, e nenhuma captura foi gerada. O Cypress só tira essa captura depois que um teste já falhou, então o tempo esgotado esconde a falha original, que não aparece no log. As duas correções de novembro funcionaram: o encerramento de sessão e o redirecionamento do visitante passaram desta vez.

Hipóteses a confirmar:

- `01-login.cy.ts` › “exibe o formulário de acesso”: é o primeiro teste da execução. A primeira visita ao Vite compila as páginas sob demanda e pode ultrapassar o tempo padrão de 6 s dos comandos. Os outros 6 testes do mesmo arquivo, que visitam a mesma tela, passaram.
- `06-responsividade.cy.ts`: os três tamanhos reprovaram, o que sugere uma causa comum. Pode ser rolagem horizontal real na tela de estoque (o que seria um defeito de RNF001) ou a troca de `cy.viewport` no Electron headless, que é o mesmo cenário em que a captura de tela trava.

Para ver a falha real, execute de novo sem captura de tela ou com o Chrome:

```bash
npx cypress run --spec "cypress/e2e/01-login.cy.ts,cypress/e2e/06-responsividade.cy.ts" --config screenshotOnRunFailure=false
# ou
npx cypress run --browser chrome --spec "cypress/e2e/01-login.cy.ts,cypress/e2e/06-responsividade.cy.ts"
```

### 2.4 Suítes que a `dev` mantém

| Suíte | Resultado em `dev` @ `96309a9` |
|---|---|
| Backend — Vitest | 1 aprovado (a `dev` removeu os specs que falhavam; `npm ci` voltou a funcionar) |
| Frontend — Vitest | Nenhum arquivo de teste (`npm run test:unit` termina com código 1) |
| Frontend — Playwright | A pasta `frontend/e2e/` foi removida da `dev` |

Detalhamento por arquivo, cenários e rastreabilidade: [relatório de testes](docs/entrega-2-testes/RELATORIO-DE-TESTES.md).

## 3. Como executar

Os testes rodam **na sua máquina**, e não dentro dos contêineres. O Docker é usado apenas para subir a aplicação (frontend, backend e banco), que os testes E2E acessam pelo navegador.

> **Por que não rodar o Cypress dentro do contêiner do frontend?** A imagem do frontend usa Alpine Linux (`node:26-alpine`), que o Cypress não suporta: o erro `Your system is missing the dependency: Xvfb` é só o primeiro sintoma. Rodar o Cypress na máquina evita o problema sem alterar as imagens do projeto.

### Pré-requisitos

| Item | Versão | Como verificar |
|---|---|---|
| Node.js | `^22.18` ou `>=24.12` | `node -v` |
| npm | 10 ou superior | `npm -v` |
| Docker + Docker Compose | qualquer versão recente | `docker compose version` |
| Arquivo `.env` na raiz | copiado de `.env.example` | `JWT_SECRET` e `VITE_API_URL=http://localhost:3000` preenchidos |

Todos os comandos abaixo partem da **raiz do repositório**. Cada pacote (`backend/` e `frontend/`) tem seu próprio `package.json`, `node_modules` e `jest.config.cjs`, então os testes precisam ser executados **dentro da pasta correspondente**.

| O quê | Pasta | Comando |
|---|---|---|
| Subir a aplicação | raiz | `docker compose up -d` |
| Jest do backend | `backend/` | `npm run test:jest:cov` |
| Jest do frontend | `frontend/` | `npm run test:jest:cov` |
| Cypress | `frontend/` | `npm run test:e2e:cypress` |

### Passo 1 — Obter a branch

```bash
git fetch origin
git checkout dev-alt-tests
```

### Passo 2 — Instalar as dependências na máquina

```bash
cd backend
npm install
cd ../frontend
npm install
cd ..
```

O `node_modules` da sua máquina é independente do que existe dentro dos contêineres (o `docker-compose.yml` monta `/app/node_modules` como volume próprio), então os dois não conflitam.

> `npm ci` também funciona: o `package-lock.json` da `dev` foi sincronizado (DEF-08 corrigido).

### Passo 3 — Testes unitários e de API do backend (Jest)

```bash
cd backend
npm run test:jest:cov
```

Resultado esperado no final da saída:

```
Test Suites: 11 passed, 11 total
Tests:       242 passed, 242 total
```

O relatório HTML de cobertura é gerado em `backend/coverage-jest/lcov-report/index.html`.

Esses testes **não precisam** do Docker nem do banco de dados.

Outros comandos úteis:

```bash
npm run test:jest                     # sem cobertura (mais rápido)
npm run test:jest:watch               # reexecuta a cada alteração
npx jest test-jest/unit/vendas        # apenas uma pasta
npx jest -t "desconto especial"       # apenas testes cujo nome contém o texto
```

### Passo 4 — Testes unitários e de componentes do frontend (Jest)

```bash
cd frontend
npm run test:jest:cov
```

Resultado esperado:

```
Test Suites: 12 passed, 12 total
Tests:       181 passed, 181 total
```

O relatório HTML é gerado em `frontend/coverage-jest/lcov-report/index.html`. Também não depende do Docker.

Para checar os tipos dos testes Jest e Cypress:

```bash
npm run typecheck:tests
```

### Passo 5 — Subir a aplicação

Necessário apenas para o Cypress.

```bash
# na raiz do repositório
docker compose up -d
docker compose ps        # frontend (5173), backend (3000) e postgres (5432) devem estar "running"
```

Abra `http://localhost:5173` no navegador para confirmar que a tela de login aparece.

> **Alternativa sem Docker:** para os testes com API simulada, basta o frontend. Rode `cd frontend && npm run dev` em um terminal separado e deixe-o aberto.

### Passo 6 — Testes E2E com Cypress

```bash
cd frontend
npx cypress install          # só na primeira vez: baixa o navegador do Cypress (~250 MB)
npx cypress verify           # opcional: confirma a instalação
npm run test:e2e:cypress     # execução headless; imprime a tabela final de resultados
```

Para acompanhar os testes visualmente, use o modo interativo:

```bash
npm run cypress:open         # escolha "E2E Testing" → navegador → clique no spec
```

Nesse modo padrão, a API é **simulada** com `cy.intercept`. O backend não precisa responder, e os dados vêm de `cypress/fixtures/`. Se algum teste falhar, as capturas ficam em `frontend/cypress/screenshots/`. O Cypress 16 avisa que o Electron está depreciado; se as capturas excederem o tempo limite, rode com o Chrome instalado: `npx cypress run --browser chrome`.

### Passo 7 (opcional) — Cypress contra a API real

Esse modo executa `99-integracao-real.cy.ts` com a aplicação completa e exige um **administrador de teste** cadastrado no banco.

**Linux, macOS e Git Bash:**

```bash
cd frontend
CYPRESS_ADMIN_CPF=11144477735 CYPRESS_ADMIN_SENHA='sua-senha' \
  npx cypress run --expose REAL_API=true
```

**Windows (PowerShell):**

```powershell
cd frontend
$env:CYPRESS_ADMIN_CPF="11144477735"; $env:CYPRESS_ADMIN_SENHA="sua-senha"
npx cypress run --expose REAL_API=true
```

**Windows (Prompt de Comando):**

```bat
cd frontend
set CYPRESS_ADMIN_CPF=11144477735
set CYPRESS_ADMIN_SENHA=sua-senha
npx cypress run --expose REAL_API=true
```

> Com o DEF-01 corrigido na `dev`, os três testes desse modo devem passar.

### Tudo de uma vez

```bash
(cd backend && npm run test:jest:cov) && (cd frontend && npm run test:jest:cov && npm run test:e2e:cypress)
```

### Problemas comuns

| Sintoma | Causa | Solução |
|---|---|---|
| `No tests found` | Comando executado na raiz | Entre em `backend/` ou `frontend/` |
| `Your system is missing the dependency: Xvfb` | Cypress executado dentro do contêiner Alpine | Execute na máquina (passo 6) |
| `Cypress verification failed` / binário ausente | Binário não baixado | `npx cypress install` |
| `cy.visit() failed trying to load http://localhost:5173` | Frontend não está rodando | Passo 5, ou `npm run dev` em `frontend/` |
| Testes de login/estoque falham com requisições não interceptadas | `VITE_API_URL` diferente de `http://localhost:3000` | Ajuste o `.env`, ou rode com `--expose apiUrl=<sua URL>` |
| `cy.screenshot()` excede 30 s | Electron headless (depreciado no Cypress 16) | `npx cypress run --browser chrome` |
| `Error: listen EADDRINUSE :5173` ao rodar `npm run dev` | O contêiner do frontend já ocupa a porta | Use só um dos dois: Docker **ou** `npm run dev` |

## 4. Organização dos testes

```
backend/
├── jest.config.cjs
└── test-jest/
    ├── setup-env.ts                 # reflect-metadata + JWT_SECRET de teste
    ├── tsconfig.json                # checagem de tipos (tipos do Jest, não do Vitest)
    ├── helpers/
    │   ├── mocks.ts                 # dublês de Repository, QueryBuilder, EntityManager, DataSource e auditoria
    │   └── fabricas.ts              # fábricas de dados válidos (usuário, cliente, veículo)
    ├── unit/
    │   ├── auth/                    # AuthService, RolesGuard, Local/JwtStrategy
    │   ├── usuarios/  clientes/  veiculos/  vendas/  relatorios/   # regras de negócio
    │   ├── auditoria/               # log de auditoria (RF-USU-16)
    │   ├── controllers/             # matriz de permissões + delegação
    │   └── dto/                     # validações class-validator (RF-EST-04, RF-CLI-05)
    └── api/http.test.ts             # HTTP real: 401/403/400/404, contratos JSON

frontend/
├── jest.config.cjs
├── test-jest/
│   ├── support/
│   │   ├── transform-vue.cjs        # compila .vue com @vue/compiler-sfc + SWC (com cobertura)
│   │   ├── transform-ts.cjs         # SWC + import.meta.env → process.env
│   │   ├── montar.ts                # monta uma view com Pinia, Router e usuário logado
│   │   └── setup.ts
│   └── unit/
│       ├── stores/  services/  router/
│       └── views/                   # Login, Estoque, Veículo, Clientes, Usuários, Layouts,
│                                    # Vendas (registro, descontos, histórico), Relatórios, Auditoria
├── cypress.config.ts
└── cypress/
    ├── support/commands.ts          # cy.entrarComo(perfil, rota)
    ├── fixtures/                    # veiculos.json, clientes.json
    └── e2e/
        ├── 01-login.cy.ts           # UC01, UC18
        ├── 02-controle-de-acesso.cy.ts   # RNF005
        ├── 03-estoque.cy.ts         # UC10, UC12
        ├── 04-cadastro-de-veiculo.cy.ts  # UC09, UC11
        ├── 05-clientes.cy.ts        # UC05, UC06, UC08
        ├── 06-responsividade.cy.ts  # RNF001
        ├── 07-vendas-e-descontos.cy.ts   # UC13, UC14, UC15
        └── 99-integracao-real.cy.ts # contra a API real (opcional)
```

**Convenção de nomes.** Cada arquivo começa com um comentário que indica os casos de uso e requisitos cobertos (ex.: `UC13 – Registrar venda (RF-VEN-01..04)`). Os títulos dos testes descrevem o comportamento esperado em português.

## 5. Defeitos encontrados

Cada defeito aberto está documentado por um teste executável marcado com **`it.failing`**. Esse teste **passa enquanto o defeito existir** e **falha quando ele for corrigido**, avisando a equipe para trocar `it.failing` por `it`. Assim, a suíte permanece verde e o defeito continua visível.

### Abertos

| ID | Gravidade | Defeito | Teste |
|---|---|---|---|
| DEF-11 | 🔴 Alta | Veículo em manutenção não volta a ficar disponível: a tela oferece “Em manutenção → Disponível”, mas a API só aceita `em_manutencao` como destino e responde 400 | `veiculos/veiculos.service.test.ts` |
| DEF-02 | 🟠 Média | Desconto de exatamente 10% não exige aprovação (`> 10` no código; regra `≥ 10`). A tela de solicitações usa o mesmo `> 10` | `vendas/vendas.service.test.ts` |
| DEF-04 | 🟠 Média | O vendedor ainda consegue cadastrar e editar veículos (RF-USU-08). A alteração de status já foi restrita ao administrador | `controllers/controllers.test.ts` |
| DEF-12 | 🟠 Média | Veículo reservado (venda pendente) pode ir para manutenção; depois disso a aprovação e a rejeição falham com 409 e a venda fica pendente para sempre | `veiculos/veiculos.service.test.ts` |
| DEF-13 | 🟡 Baixa | No relatório de desempenho, o filtro de período fica no `WHERE` e não na condição do `LEFT JOIN`: vendedores sem vendas no período somem do relatório | `relatorios/relatorios.service.test.ts` |
| DEF-10 | 🟡 Baixa | “Versão” é opcional no formulário e obrigatória na API | `views/CadastrarVeiculoView.test.ts` |

### Corrigidos pela equipe desde novembro

| ID | Defeito | Como foi corrigido | Teste que agora comprova |
|---|---|---|---|
| DEF-07 | Hash da senha exposto em `/vendas` | `select: false` na coluna `senha` (commit `ced1b32`) | `api/http.test.ts` |
| DEF-01 | Filtro por ano do estoque sempre 400 | DTO e serviço aceitam `anoMin/anoMax` e `anoInicio/anoFim` | DTO, serviço, API e Cypress 03/99 |
| DEF-03 | Status `vendido`/`reservado` alterável manualmente | Só `em_manutencao` é aceito (mas veja DEF-11 e DEF-12) | `veiculos/veiculos.service.test.ts` |
| DEF-05 | CPF de usuário duplicado → 500 | Verificação prévia com 409 | `usuarios/usuarios.service.test.ts` |
| DEF-06 | E-mail/CPF de outro cliente na edição → 500 | Verificação com `id_cliente <> :id` e 409 | `clientes/clientes.service.test.ts` |
| DEF-08 | Vitest vermelho e `npm ci` falhando | Specs quebrados removidos e lockfile sincronizado | — |
| DEF-09 | Busca de clientes diferenciava maiúsculas | `ILike` | `clientes/clientes.service.test.ts` |

Descrição, impacto e correção sugerida de cada item: [relatório, seção 6](docs/entrega-2-testes/RELATORIO-DE-TESTES.md#6-defeitos-encontrados).

## 6. Decisões técnicas

| Decisão | Motivo |
|---|---|
| **SWC** como transpilador do Jest (`@swc/jest`) | O NestJS 12 é publicado só como ESM; o SWC transpila os pacotes `@nestjs/*`, suporta `emitDecoratorMetadata` (necessário à injeção de dependência) e é muito mais rápido que o `ts-jest` |
| Arquivos `*.test.ts` em pastas `test-jest/` | Separação total do Vitest (`*.spec.ts`); nenhuma ferramenta executa testes da outra |
| `import { describe, it, expect } from '@jest/globals'` | Evita conflito com os tipos globais do Vitest declarados no `tsconfig.json` do backend |
| `jest.mock` com o **`jest` global** | O SWC só eleva (*hoist*) `jest.mock` acima dos imports quando o identificador é o global |
| Transformador `.vue` próprio em vez do `@vue/vue3-jest` | Com TypeScript 6, o vue3-jest descarta os imports do template (`_openBlock is not defined`). O compilador oficial (`@vue/compiler-sfc`, modo `inlineTemplate`, o mesmo do build de produção) + SWC resolve o problema, e o `babel-plugin-istanbul` permite medir a cobertura |
| Cobertura de `.vue` medida sobre o código compilado | As linhas não cobertas reportadas para `.vue.ts` referem-se ao componente compilado (template + script), e não às linhas do arquivo `.vue` |
| Cypress com `cy.intercept` por padrão | Os E2E rodam em qualquer máquina, sem banco nem backend, e são determinísticos. O spec `99-integracao-real` valida a integração verdadeira quando o ambiente existe |
| Dublês de TypeORM em vez de banco em memória | Rapidez (~3 s por suíte) e foco na regra de negócio. A integração com PostgreSQL fica para o modo real do Cypress e para uma futura suíte com Testcontainers |

## 7. Como manter a suíte

- **Ao corrigir um DEF**, rode a suíte. O teste `it.failing` correspondente vai falhar; troque-o por `it` e atualize a tabela da seção 5.
- **Ao criar um endpoint**, acrescente uma linha à matriz de `controllers.test.ts`; o teste falha se o endpoint não tiver *guards*.
- **Ao criar uma tela**, use `montar(View, { caminho, perfil })` de `frontend/test-jest/support/montar.ts`.
- **Antes de abrir um PR**, rode `npm run test:jest:cov` nos dois pacotes. O backend tem limite mínimo de cobertura (`coverageThreshold`: 80% de statements e linhas, 70% de branches).
- **Autoria dos commits:** os commits desta branch foram criados com um autor genérico. Antes do push, rode `git rebase dev --exec "git commit --amend --no-edit --reset-author"` para que fiquem no nome de quem os envia.
