# Relatório de Execução e Cobertura de Testes — Entrega 2

| Campo | Valor |
|---|---|
| **Projeto** | AutoSeller — Sistema de Gestão de Vendas de Automóveis |
| **Disciplina** | Engenharia de Software · Prazo: 15/11/2026 |
| **Branch / base** | `dev-alt-tests`, sincronizada com `dev` @ `96309a9` (07/12/2026) |
| **Data da execução** | Jest: 07/12/2026 · Cypress: 07/11/2026 (última execução registrada) |
| **Ambiente** | Linux (Ubuntu 24, contêiner), Node.js 22.23, npm 10 · Cypress executado pela equipe com Node.js 24.15 |
| **Ferramentas** | Jest 30.5 + SWC 1.16 · Vue Test Utils 2.5 + jsdom · Supertest 7 · Cypress 16.2.1 |
| **Responsável pela execução** | _(preencher: nome do integrante)_ |

> **Histórico deste relatório.** A primeira versão (07/11/2026) mediu a `dev` @ `64dd43d`. Em 07/12/2026 a branch recebeu 72 commits da `dev` (auditoria, venda registrada pelo administrador, edição de usuários, relatórios de estoque e desempenho com CSV, migrations, seeds e Swagger). Os testes foram adaptados, ampliados e medidos de novo; os números abaixo são os atuais.

---

## 1. Resumo executivo

| Indicador | Backend (Jest) | Frontend (Jest) | Frontend E2E (Cypress) |
|---|---:|---:|---:|
| Suítes (arquivos) | 11 | 12 | 8 |
| Casos de teste | 242 | 181 | 45 (42 simulados + 3 reais) |
| Aprovados | 242 | 181 | _(preencher após nova execução)_ |
| Reprovados | 0 | 0 | _(preencher)_ |
| **Taxa de sucesso** | **100%** | **100%** | _(preencher)_ |
| Testes que documentam defeitos abertos (`it.failing`) | 6 | 1¹ | 0 |
| Tempo de execução | ≈ 4,2 s | ≈ 4,0 s | _(preencher)_ |
| Cobertura de statements | **97,95%** (575/587) | **88,96%** (2177/2447) | — |
| Cobertura de branches | **91,18%** (207/227) | **84,81%** (1977/2331) | — |
| Cobertura de funções | **90,75%** (108/119) | **86,28%** (453/525) | — |
| Cobertura de linhas | **97,93%** (569/581) | **91,64%** (2040/2226) | — |

¹ No frontend, o DEF-10 é documentado por um teste comum, que registra o comportamento atual; a falha correspondente ocorre na API.

**Evolução desde novembro**

| Indicador | 07/11 (`64dd43d`) | 07/12 (`96309a9`) |
|---|---:|---:|
| Testes Jest backend | 184 | 242 |
| Testes Jest frontend | 123 | 181 |
| Cenários Cypress | 36 | 45 |
| Cobertura de linhas backend / frontend | 97,77% / 95,65% | 97,93% / 91,64% |
| Defeitos abertos | 10 | 6 (7 corrigidos, 3 novos) |

**Conclusão.** As duas suítes Jest estão integralmente aprovadas e acima da meta de 80% de linhas. A equipe corrigiu os dois defeitos graves de novembro (exposição do hash de senha e filtro de ano). A sincronização revelou três defeitos novos, um deles de gravidade alta: **um veículo colocado em manutenção não consegue mais voltar a ficar disponível** (DEF-11).

### 1.1 Cypress

A execução de 07/11/2026 (36 testes) teve 31 aprovados, 2 reprovados e 3 pendentes. Os dois reprovados tinham erro no próprio teste:

| Spec | Causa | Correção |
|---|---|---|
| `01-login.cy.ts` › encerrar sessão | `cy.go('back')` após um `router.replace` saía da aplicação para `about:blank`; o Cypress travava ao fotografar a página em branco (`cy.screenshot()` > 30 s) | O teste agora reabre `/dashboard` e verifica que o login é exigido |
| `02-controle-de-acesso.cy.ts` › redirect do visitante | Esperava `redirect=%2Fadmin%2Fclientes`, mas o Vue Router não codifica `/` na query | O parâmetro é lido com `URLSearchParams` e comparado já decodificado |

Também foram feitas estas mudanças: o cenário do filtro de ano em `03-estoque.cy.ts` agora espera sucesso (DEF-01 corrigido); `02-controle-de-acesso.cy.ts` passou a cobrir `/admin/descontos` e `/admin/auditoria`; e foi criado `07-vendas-e-descontos.cy.ts`. **A suíte precisa ser executada de novo localmente** (o binário do Cypress não pôde ser baixado no ambiente de elaboração), e as seções 1 e 4.3 devem ser preenchidas com o resultado.

## 2. Estratégia de testes

| Nível | O que valida | Ferramenta | Dependências externas |
|---|---|---|---|
| **Unitário — backend** | Regras de negócio dos serviços, guards, estratégias de autenticação, validações dos DTOs, matriz de permissões | Jest + SWC + `@nestjs/testing` | Nenhuma: TypeORM substituído por dublês |
| **API / componente HTTP — backend** | Aplicação Nest real, com Express, `ValidationPipe`, JWT assinado e guards, verificando códigos HTTP e contratos JSON | Jest + Supertest | Nenhuma: serviços simulados |
| **Unitário/componente — frontend** | Store Pinia, serviços HTTP (inclusive a validação defensiva das respostas), interceptor do axios, guards do router e telas Vue renderizadas em jsdom | Jest + Vue Test Utils | Nenhuma: serviços HTTP simulados |
| **End-to-end — frontend** | Fluxos completos no navegador: login, controle de acesso, estoque, cadastros, vendas, aprovação de descontos e responsividade | Cypress | Vite em execução; API simulada por `cy.intercept` |
| **Integração real** | Navegador → API → PostgreSQL | Cypress (`99-integracao-real.cy.ts`) | `docker compose up` e usuário de teste |

**Técnicas aplicadas**
- **Partição de equivalência e análise de valor-limite:** desconto de 9,99%, 10% e 15%; ano 1885, 1886 e o ano seguinte ao atual; preço 0 e 0,01; CPF com 10 e 11 dígitos; placa no padrão antigo e no Mercosul.
- **Tabelas de decisão:** perfil × rota (matriz RNF005); perfil × percentual de desconto → status da venda e do veículo.
- **Teste de transição de estados:** veículo (`disponivel`, `reservado`, `vendido`, `em_manutencao`) e venda (`pendente`, `concluida`, `cancelada`).
- **Teste de concorrência simulada:** `UPDATE ... WHERE status = 'disponivel'` com `affected = 0`, para provar a proteção contra venda dupla.
- **Teste de segurança:** token ausente, adulterado ou expirado; acesso por URL direta; *open redirect* no login; exposição de hash.
- **Auditoria transacional:** verificação de que o registro em `auditorias` é gravado no mesmo `EntityManager` da operação e não é gravado quando ela falha.
- **Testes como documentação de defeitos:** `it.failing`.

## 3. Cobertura de código detalhada

### 3.1 Backend

Todos os arquivos não listados abaixo têm **100%** nas quatro métricas: serviços de auth, usuários, vendas e auditoria; todos os controllers exceto clientes; guards, estratégias e os DTOs de clientes, usuários, vendas, relatórios e login.

| Arquivo | Stmts % | Branch % | Funcs % | Lines % |
|---|---:|---:|---:|---:|
| `veiculos/veiculos.service.ts` | 100 | 98,27 | 100 | 100 |
| `clientes/clientes.service.ts` | 100 | 96,66 | 100 | 100 |
| `relatorios/relatorios.service.ts` | 97,82 | 96,15 | 100 | 97,77 |
| `clientes/clientes.controller.ts` | 93,33 | 100 | 83,33 | 93,33 |
| `veiculos/dto/criar-veiculo.dto.ts` | 100 | 50 | 100 | 100 |
| `veiculos/dto/atualizar-veiculo.dto.ts` | 54,54 | 8,33 | 16,66 | 54,54 |
| `auditoria/auditoria.entity.ts` | 75 | 100 | 0 | 75 |
| `vendas/venda.entity.ts` | 55,55 | 100 | 0 | 55,55 |
| **Total** | **97,95** | **91,18** | **90,75** | **97,93** |

Ficam fora da medição: `main.ts` (bootstrap), `*.module.ts` (composição de dependências) e `src/database/**` (migrations, seeds e `data-source`, que são scripts de infraestrutura).

**Leitura das lacunas**
- `atualizar-veiculo.dto.ts` e as branches de `criar-veiculo.dto.ts` correspondem às funções `@Transform(({ value }) => typeof value === 'string' ? … : value)`; o ramo “valor não-string” não é exercitado campo a campo. Não há regra de negócio envolvida.
- `venda.entity.ts` e `auditoria.entity.ts`: as funções-seta de `@ManyToOne(() => …)` só são chamadas pelo TypeORM ao montar metadados com uma conexão real.
- `relatorios.service.ts`: o ramo de data final do relatório de desempenho é o trecho onde está o DEF-13.

### 3.2 Frontend

| Arquivo | Stmts % | Branch % | Funcs % | Lines % |
|---|---:|---:|---:|---:|
| `services/*.ts` (exceto relatórios) · `stores/auth.ts` · `types/veiculo.ts` | 100 | 100 | 100 | 100 |
| `services/relatorios.service.ts` | 97,87 | 87,27 | 100 | 97,72 |
| `router/index.ts` | 97,82 | 81,25 | 100 | 97,67 |
| `views/LoginView.vue` | 100 | 98,43 | 100 | 100 |
| `views/DashboardView.vue` · `VendedorDashboardView.vue` | 100 | 100 | 100 | 100 |
| `views/CadastrarVeiculoView.vue` | 97,32 | 89,76 | 97,95 | 98,57 |
| `views/CadastrarVendaView.vue` | 96,21 | 95,23 | 100 | 97,50 |
| `views/VeiculosVendedorView.vue` | 96,17 | 90,34 | 95,12 | 97,61 |
| `views/InativarUsuarioView.vue` | 94,11 | 92,42 | 84,21 | 95,06 |
| `views/ListaUsuariosView.vue` | 90,42 | 89,17 | 79,41 | 93,82 |
| `views/CadastrarClienteView.vue` | 93,02 | 87,62 | 92,10 | 93,78 |
| `views/CadastrarUsuarioView.vue` | 91,86 | 93,42 | 86,66 | 98,64 |
| `views/SolicitacoesDescontoView.vue` | 85,57 | 78,15 | 83,33 | 91,39 |
| `views/AuditoriaView.vue` | 84,37 | 83,04 | 84,21 | 88,02 |
| `views/ClientesView.vue` | 82,14 | 76,69 | 78,78 | 87,30 |
| `views/EditarUsuarioView.vue` | 81,50 | 74,07 | 66,66 | 84,84 |
| `views/HistoricoVendasView.vue` | 75,20 | 75,57 | 79,16 | 81,90 |
| `views/RelatoriosView.vue` | 74,18 | 65,23 | 77,27 | 77,95 |
| `layouts/VendLayout.vue` | 93,02 | 100 | 78,57 | 92,68 |
| `layouts/AdminLayout.vue` | 80,95 | 95,89 | 58,62 | 80,00 |
| **Total** | **88,96** | **84,81** | **86,28** | **91,64** |

> Para arquivos `.vue`, a cobertura é calculada sobre o componente **compilado** (script + função de render). Por isso o relatório HTML os lista como `*.vue.ts`. As lacunas restantes são majoritariamente a exportação em PDF de relatórios (usa `window.print`), manipuladores de navegação do menu e estados de erro de carregamento secundários.

## 4. Cenários testados

### 4.1 Backend — 242 casos

| Suíte | Casos | Cenários principais | UC / requisito |
|---|---:|---|---|
| `auth/auth.service.test.ts` | 5 | CPF inexistente; usuário inativo não autentica e a senha nem é comparada; senha incorreta; `bcrypt.compare` contra o hash; payload do JWT sem senha | UC01, RNF004 |
| `auth/guards-e-estrategias.test.ts` | 10 | `RolesGuard` (tabela de decisão); requisição sem usuário; `LocalStrategy` monta o `LoginDto` e devolve 401 genérico; `JwtStrategy`; falha segura sem `JWT_SECRET` | RNF005 |
| `usuarios/usuarios.service.test.ts` | 15 | Listagem e busca sem senha; `select` explícito da senha no login; cadastro com hash custo 10 e **auditoria `USUARIO_CADASTRADO` na mesma transação**; CPF duplicado → 409 sem gravar nada; edição de nome/senha (ao menos um campo, 404, usuário inativo, novo hash); inativação por id + CPF, `UPDATE` condicional contra concorrência e auditoria `USUARIO_INATIVADO` | UC02–UC04, RF-USU-16 |
| `clientes/clientes.service.test.ts` | 18 | Duplicidade por CPF ou e-mail; busca com `ILike`; PATCH parcial; ao menos um campo; inativo não é editado; duplicidade só contra **outros** clientes; inativar já inativo → 409 | UC05–UC08 |
| `veiculos/veiculos.service.test.ts` | 28 | Cadastro transacional com auditoria `VEICULO_CADASTRADO`; unicidade; filtros combinados com `trim`; `anoMin/anoMax` e prioridade de `anoInicio/anoFim`; faixas de preço e ano invertidas → 400; edição bloqueada para vendido; status só para `em_manutencao` · **DEF-11**, **DEF-12** | UC09–UC12 |
| `vendas/vendas.service.test.ts` | 40 | Pré-condições; transação única; desconto e comissão; `UPDATE` condicional e concorrência; **vendedor responsável × quem registrou**; administrador precisa indicar vendedor ativo; desconto especial do vendedor → pendente/reservado; aprovar/rejeitar com auditoria (e sem auditoria quando falha); histórico restrito ao vendedor; `buscarPorId` do vendedor só para venda própria · **DEF-02** | UC13–UC16, RF-USU-03 |
| `relatorios/relatorios.service.test.ts` | 14 | Faturamento (só concluídas, agregação, datas, CSV com BOM e cabeçalhos em português); estoque com os 4 status sempre presentes e CSV; desempenho (LEFT JOIN, vendedor vê só o próprio, filtro por vendedor, CSV) · **DEF-13** | UC17, UC22 |
| `auditoria/auditoria.service.test.ts` | 2 | Ordem decrescente; do autor só `id` e `nome` (nunca CPF ou hash) | UC21 |
| `controllers/controllers.test.ts` | 34 | Matriz com **25 endpoints** × perfis (inclui edição de usuário, status de veículo, 6 rotas de relatório e auditoria); delegação de todos os controllers com o usuário do JWT · **DEF-04** (2) | RNF005 |
| `dto/validacao-dtos.test.ts` | 60 | Regras anteriores + `IsCPF` (dígito verificador) em cliente, usuário e login; `LoginDto`; `AtualizarUsuarioDto` não aceita CPF/perfil; `id_usuario_responsavel`; `anoMin/anoMax/anoInicio/anoFim`; filtro de desempenho | RF-EST-04, RF-CLI-05 |
| `api/http.test.ts` | 16 | 401 (sem token, adulterado, expirado); 403 para vendedor em `/usuarios`, `/vendas/:id/aprovar` e `/veiculos/:id/status`; 201/400/404 com contratos JSON; `anoMin/anoMax` → 200; hash não selecionado por padrão | RNF004, RNF005 |

### 4.2 Frontend (Jest) — 181 casos

| Suíte | Casos | Cenários principais | UC / requisito |
|---|---:|---|---|
| `stores/auth.store.test.ts` | 7 | Sessão restaurada, login, 401, erro genérico, sair | UC01, UC18 |
| `services/services.test.ts` | 13 | Contratos de auth, clientes, usuários e veículos; `mensagemErroApi` | Contratos REST |
| `services/servicos-novos.test.ts` | 16 | Vendas (cadastrar, listar, aprovar, rejeitar); edição de usuário; auditoria e relatórios **recusam respostas malformadas**; CSV como `Blob`, nome do arquivo via `Content-Disposition` (inclusive `filename*=UTF-8''` e remoção de caminhos), arquivo vazio | UC13–UC17, UC21, UC22 |
| `services/api.test.ts` | 3 | `baseURL`, `Authorization: Bearer` | UC01 |
| `router/guards.test.ts` | 24 | Visitante, recarga, token expirado; redirecionamentos por perfil (incluindo auditoria e descontos); acessos às telas novas | RNF005 |
| `views/LoginView.test.ts` | 14 | Validação de CPF, redirect seguro, *open redirect*, acessibilidade, duplo envio | UC01 |
| `views/VeiculosVendedorView.test.ts` | 13 | Filtros, faixas, alteração de status | UC10, UC12 |
| `views/CadastrarVeiculoView.test.ts` | 17 | Cadastro, validações, edição · DEF-10 | UC09, UC11 |
| `views/Clientes.test.ts` | 20 | Consulta, *debounce*, inativação, cadastro e edição | UC05–UC08 |
| `views/Usuarios-e-layouts.test.ts` | 22 | Cadastro e inativação na lista (modais) e nas telas dedicadas; filtros; logout nos dois layouts | UC02–UC04, UC18 |
| `views/Vendas.test.ts` | 21 | Registro de venda (só clientes ativos e veículos disponíveis, resumo financeiro, vendedor × administrador com responsável, pendente, 409); aprovação/reprovação com confirmação; visão do vendedor; histórico com filtro vindo da URL; edição de usuário (só campos alterados, confirmação de senha, id inválido) | UC13–UC16, UC04b |
| `views/Relatorios-e-auditoria.test.ts` | 11 | Carga inicial dos 3 relatórios, alternância, período, CSV, erro; auditoria com filtros por autor, ação, texto e período, detalhes e nova tentativa | UC17, UC21, UC22 |

### 4.3 Frontend E2E (Cypress) — 45 casos

| Spec | Casos | Cenários | Resultado 07/11 | Resultado atual |
|---|---:|---|---|---|
| `01-login.cy.ts` | 7 | Formulário, validação, login por perfil, 401, mostrar senha, **encerrar sessão (corrigido)** | 6 ✔ · 1 ✘ | _(preencher)_ |
| `02-controle-de-acesso.cy.ts` | 10 | **Redirect e retorno (corrigido)**; 7 rotas de admin por vendedor; admin em rota de vendedor; sessão expirada | 7 ✔ · 1 ✘ | _(preencher)_ |
| `03-estoque.cy.ts` | 7 | Listagem, query string, faixa inválida, **filtro de ano com sucesso**, permissões de status | 7 ✔ | _(preencher)_ |
| `04-cadastro-de-veiculo.cy.ts` | 4 | Cadastro, erros, 409, edição | 4 ✔ | _(preencher)_ |
| `05-clientes.cy.ts` | 4 | Busca, cadastro, CPF duplicado, inativação | 4 ✔ | _(preencher)_ |
| `06-responsividade.cy.ts` | 3 | 390, 820 e 1366 px | 3 ✔ | _(preencher)_ |
| `07-vendas-e-descontos.cy.ts` | 7 | Resumo financeiro, venda concluída, venda pendente, 409, aprovar, reprovar, bloqueio do vendedor | — (novo) | _(preencher)_ |
| `99-integracao-real.cy.ts` | 3 | Login real e estoque; 401; filtro de ano → 200 | 3 pendentes | _(pulado sem `REAL_API`)_ |

## 5. Rastreabilidade casos de uso × testes

| Caso de uso | Backend unit | Backend API | Frontend unit | Cypress |
|---|:---:|:---:|:---:|:---:|
| UC01 Autenticar | ✔ | ✔ | ✔ | ✔ |
| UC02 Cadastrar usuário | ✔ | — | ✔ | — |
| UC03 Inativar usuário | ✔ | — | ✔ | — |
| UC04 Consultar/editar usuários | ✔ | ✔ | ✔ | ✔ (acesso) |
| UC05–UC08 Clientes | ✔ | — | ✔ | ✔ |
| UC09–UC12 Veículos | ✔ | ✔ | ✔ | ✔ |
| UC13 Registrar venda | ✔ | ✔ | ✔ | ✔ |
| UC14 Desconto especial | ✔ | — | ✔ | ✔ |
| UC15 Aprovar/reprovar | ✔ | ✔ (403) | ✔ | ✔ |
| UC16 Histórico de vendas | ✔ | ✔ | ✔ | — |
| UC17 Faturamento | ✔ | — | ✔ | — |
| UC18 Encerrar sessão | — | — | ✔ | ✔ |
| UC21 Log de auditoria | ✔ | — | ✔ | ✔ (acesso) |
| UC22 Relatórios de estoque, desempenho e CSV | ✔ | — | ✔ | — |
| RNF001 Responsividade | — | — | — | ✔ |
| RNF004 Hash de senha | ✔ | ✔ | — | — |
| RNF005 Acesso por perfil | ✔ | ✔ | ✔ | ✔ |
| RNF007 Auditoria de operações críticas | ✔ | — | — | — |

UC19 (test drive) foi retirado do escopo pela equipe (commit `8aaaa8d`). UC20 (cancelar venda com justificativa) não está na `dev` atual.

## 6. Defeitos encontrados

Os testes `it.failing` **passam enquanto o defeito existe**; quando a correção é feita, eles falham e sinalizam que devem ser convertidos em `it`.

### 6.1 Abertos

| ID | Gravidade | Descrição | Evidência | Correção sugerida |
|---|---|---|---|---|
| **DEF-11** | 🔴 Alta | Veículo em manutenção nunca volta a ficar disponível. A tela de estoque oferece “Em manutenção → Disponível”, mas `atualizarStatus` rejeita qualquer destino diferente de `em_manutencao` com 400. Introduzido junto com a correção do DEF-03. | `veiculos › [DEF-11]` | Aceitar `disponivel` quando o status atual for `em_manutencao`, e `em_manutencao` só quando for `disponivel`. |
| **DEF-02** | 🟠 Média | Desconto de exatamente 10% concluído sem aprovação. Regra: ≥ 10% (RF-VEN-05; README do projeto pede testar o limite). A tela `SolicitacoesDescontoView` usa o mesmo `> 10`. | `vendas › [DEF-02]` | Trocar `> 10` por `>= 10` no serviço e na tela. |
| **DEF-04** | 🟠 Média | `POST /veiculos` e `PATCH /veiculos/:id` aceitam `vendedor` (RF-USU-08). A alteração de status já foi restrita ao administrador. | `controllers › [DEF-04]` (2) | `@Roles('admin')` nos dois handlers e remover as rotas de cadastro/edição de veículo da área do vendedor. |
| **DEF-12** | 🟠 Média | Veículo `reservado` (venda pendente) pode ir para manutenção. Depois disso, aprovar e rejeitar falham com 409 “O veículo não está mais reservado” e a venda fica pendente indefinidamente. | `veiculos › [DEF-12]` | Só permitir manutenção a partir de `disponivel`. |
| **DEF-13** | 🟡 Baixa | Relatório de desempenho: o período é aplicado no `WHERE` (`venda.data_venda >= …`) e não na condição do `LEFT JOIN`. Vendedores sem vendas no período desaparecem do relatório justamente quando há filtro de data. | `relatorios › [DEF-13]` | Mover as condições de data para o terceiro argumento do `leftJoin`. |
| **DEF-10** | 🟡 Baixa | “Versão” é opcional no formulário de veículo, mas obrigatória na API → 400 com mensagem em inglês. | `CadastrarVeiculoView › [DEF-10]` | Tornar o campo obrigatório na tela ou opcional no DTO e na entidade. |

### 6.2 Corrigidos pela equipe desde 07/11

| ID | Defeito | Correção | Teste que agora comprova |
|---|---|---|---|
| DEF-07 | Hash da senha devolvido em `/vendas` | `select: false` em `usuarios.senha` (`ced1b32`) | `api/http.test.ts` |
| DEF-01 | Filtro de ano do estoque sempre 400 | `anoMin/anoMax` e `anoInicio/anoFim` no DTO e no serviço | DTO, serviço, API, Cypress 03 e 99 |
| DEF-03 | `vendido`/`reservado` definidos manualmente | Só `em_manutencao` é aceito (ver DEF-11/12) | `veiculos.service.test.ts` |
| DEF-05 | CPF de usuário duplicado → 500 | Verificação prévia → 409 | `usuarios.service.test.ts` |
| DEF-06 | CPF/e-mail de outro cliente na edição → 500 | Verificação com `id_cliente <> :id` → 409 | `clientes.service.test.ts` |
| DEF-08 | Vitest vermelho e `npm ci` falhando | Specs quebrados removidos; lockfile sincronizado | Execução de `npm ci` e `vitest run` |
| DEF-09 | Busca de clientes sensível a maiúsculas | `ILike` | `clientes.service.test.ts` |

### 6.3 Observações (não classificadas como defeito)

- O CORS do backend não expõe `Content-Disposition`; o navegador não lê o nome do CSV e o frontend usa o nome padrão (que hoje é igual). Se os nomes passarem a variar, acrescentar `exposedHeaders: ['Content-Disposition']`.
- A auditoria registra a rejeição com `detalhes.statusAtual = 'rejeitada'`, enquanto a venda fica com status `cancelada`.

### 6.4 Situação das suítes da `dev`

| Suíte | Resultado em `dev` @ `96309a9` |
|---|---|
| Backend — Vitest | 1 aprovado · 0 reprovados (só `app.controller.spec.ts`) |
| Frontend — Vitest | Nenhum arquivo de teste: `npm run test:unit` termina com código 1 |
| Frontend — Playwright | Pasta `frontend/e2e/` removida |

## 7. Instruções de execução

```bash
# 1. Dependências (uma vez)
cd backend  && npm install
cd ../frontend && npm install && npx cypress install

# 2. Backend – testes + cobertura
cd backend
npm run test:jest:cov
#   Relatório HTML: backend/coverage-jest/lcov-report/index.html
#   Resumo JSON:    backend/coverage-jest/coverage-summary.json

# 3. Frontend – testes + cobertura
cd ../frontend
npm run test:jest:cov
#   Relatório HTML: frontend/coverage-jest/lcov-report/index.html

# 4. Frontend – E2E (API simulada)
npm run dev                        # em outro terminal
npm run test:e2e:cypress           # resultados no terminal; prints de falhas em cypress/screenshots
#   (se a captura de tela exceder 30 s no Electron: npx cypress run --browser chrome)

# 5. (Opcional) E2E contra a API real
docker compose up -d               # na raiz do repositório
CYPRESS_ADMIN_CPF=<cpf> CYPRESS_ADMIN_SENHA=<senha> npx cypress run --expose REAL_API=true
```

**Como interpretar a saída do Jest:** `Tests: 242 passed, 242 total` (backend) e `Tests: 181 passed, 181 total` (frontend) indicam sucesso total. Testes marcados `[DEF-xx]` aparecem como aprovados porque são `it.failing`. Se algum deles começar a **reprovar**, isso significa que o defeito foi corrigido; troque `it.failing` por `it`.

**Para gerar os números deste relatório em formato de máquina:**

```bash
npx jest --coverage --json --outputFile=resultado-jest.json
```

## 8. Limitações e próximos passos

1. **Executar o Cypress localmente** e preencher as seções 1 e 4.3 (a suíte cresceu de 36 para 45 cenários).
2. **Corrigir DEF-11 antes da apresentação:** hoje um veículo colocado em manutenção fica preso nesse estado.
3. **Testes de integração com PostgreSQL real** (ex.: Testcontainers) para validar constraints UNIQUE, FKs, as migrations e o comportamento transacional verdadeiro (inclusive o rollback da auditoria), hoje verificados com dublês.
4. **CI no GitHub Actions:** rodar `test:jest:cov` nos dois pacotes a cada PR e bloquear o merge abaixo do limite de cobertura. Como a `dev` removeu os specs do Vitest do frontend, o script `test:unit` também precisa ser ajustado ou apontado para o Jest.
5. **Desempenho (RNF003):** medir `GET /veiculos` e os relatórios com massa de dados (os seeds da `dev` ajudam), com meta de ≤ 2 s.
