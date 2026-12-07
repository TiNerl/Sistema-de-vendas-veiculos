# Entrega 1 — Modelagem e Arquitetura do Sistema

**Projeto:** AutoSaller — Sistema de Gestão de Vendas de Automóveis
**Disciplina:** Engenharia de Software · **Prazo:** 10/11/2026
**Base da modelagem:** código da branch `dev` no commit `64dd43d` (06/11/2026), BRD/Planejamento do Projeto Integrador I e DER publicado em `docs/`.

## Documentos

| # | Documento | Conteúdo |
|---|---|---|
| 1 | [Casos de Uso](01-casos-de-uso.md) | Diagrama (Mermaid), atores, 22 casos de uso e especificação completa (pré-condições, fluxos principal e alternativos, pós-condições, regras) |
| 2 | [Arquitetura do Sistema](02-arquitetura.md) | Diagrama de blocos, implantação (Docker), sequência de login e de venda, protocolos, responsabilidades das camadas, catálogo de endpoints |
| 3 | [Estrutura de Dados](03-estrutura-de-dados.md) | DER (Mermaid), diagrama de classes, dicionário de dados com tipos, PK/FK, restrições e cardinalidades |

## Convenções usadas

Esta modelagem descreve **o sistema como ele está implementado** e, separadamente, **o que ainda está planejado**. A distinção é importante para a banca: um diagrama que mostra funcionalidades inexistentes como prontas não sobrevive à demonstração.

| Selo | Significado |
|---|---|
| ✅ **Implementado** | Existe no backend e no frontend, com fluxo ponta a ponta |
| 🟡 **Parcial** | Existe apenas no backend (API) ou apresenta defeito conhecido |
| ⚪ **Planejado** | Consta no BRD/cronograma, ainda sem código |

Os defeitos citados (DEF-01 a DEF-10) estão descritos e comprovados por testes automatizados na Entrega 2 ([relatório de testes](../entrega-2-testes/RELATORIO-DE-TESTES.md)).

## Rastreabilidade resumida

Situação atualizada em 07/12/2026 (`dev` @ `96309a9`). A versão entregue em 10/11 descrevia a `dev` @ `64dd43d`; as mudanças estão resumidas na seção seguinte.

| Caso de uso | Requisitos | Módulo backend | Tela (frontend) | Status |
|---|---|---|---|---|
| UC01 Autenticar usuário | RNF004, RNF005 | `auth` | `LoginView` | ✅ |
| UC02 Cadastrar usuário | RF-USU-09 | `usuarios` | `ListaUsuariosView` (modal), `CadastrarUsuarioView` | ✅ |
| UC03 Inativar usuário | RF-USU-15 | `usuarios` | `ListaUsuariosView` (modal), `InativarUsuarioView` | ✅ |
| UC04 Consultar e editar usuários | RF-USU-09 | `usuarios` | `ListaUsuariosView`, `EditarUsuarioView` | ✅ |
| UC05 Cadastrar cliente | RF-CLI-01, 05, RF-USU-01 | `clientes` | `CadastrarClienteView` | ✅ |
| UC06 Consultar clientes | RF-CLI-02, 11 | `clientes` | `ClientesView` | ✅ |
| UC07 Editar cliente | RF-CLI-03, 05 | `clientes` | `CadastrarClienteView` | ✅ |
| UC08 Inativar cliente | RF-CLI-04 | `clientes` | `ClientesView` | ✅ |
| UC09 Cadastrar veículo | RF-EST-01, 04, RF-USU-08 | `veiculos` | `CadastrarVeiculoView` | 🟡 DEF-04, DEF-10 |
| UC10 Consultar estoque | RF-EST-02, 06, RF-USU-04 | `veiculos` | `VeiculosVendedorView` | ✅ |
| UC11 Editar veículo | RF-EST-02, 04 | `veiculos` | `CadastrarVeiculoView` | 🟡 DEF-04 |
| UC12 Alterar status do veículo | RF-EST-03, RF-USU-14 | `veiculos` | `VeiculosVendedorView` | 🟡 DEF-11, DEF-12 |
| UC13 Registrar venda | RF-VEN-01..04, RF-USU-02 | `vendas` | `CadastrarVendaView` | ✅ |
| UC14 Solicitar desconto especial | RF-VEN-05, RF-USU-06 | `vendas` | `CadastrarVendaView`, `SolicitacoesDescontoView` | 🟡 DEF-02 |
| UC15 Aprovar/reprovar desconto | RF-USU-12 | `vendas` | `SolicitacoesDescontoView` | ✅ |
| UC16 Consultar histórico de vendas | RF-VEN-06, RF-CLI-07, RF-USU-03 | `vendas` | `HistoricoVendasView` | ✅ |
| UC17 Emitir relatório de faturamento | RF-REL-01 | `relatorios` | `RelatoriosView` | ✅ |
| UC18 Encerrar sessão | RNF005 | — (stateless) | layouts | ✅ |
| UC19 Gerenciar test drive | RF-CLI-08, 09, RF-USU-05 | — | — | ❌ retirado do escopo (`8aaaa8d`) |
| UC20 Cancelar venda | RF-VEN-07 | — | — | ⚪ |
| UC21 Consultar log de auditoria | RF-USU-16, RNF007 | `auditoria` | `AuditoriaView` | ✅ |
| UC22 Relatórios de estoque, desempenho e exportação | RF-REL-02..05, RF-USU-03, 07, 10 | `relatorios` | `RelatoriosView` | 🟡 DEF-13 |

## Mudanças no modelo desde a entrega de 10/11

Os documentos 01–03 foram mantidos como entregues; esta seção registra o que a `dev` alterou depois. O DER (documento 03) já está atualizado.

**Dados**
- Nova tabela `auditorias` (`id`, `ator_id` → `usuarios`, `acao`, `recurso_tipo`, `recurso_id`, `detalhes jsonb`, `criada_em`). Registra `USUARIO_CADASTRADO`, `USUARIO_INATIVADO`, `VEICULO_CADASTRADO`, `VENDA_APROVADA` e `VENDA_REJEITADA`, sempre **na mesma transação** da operação.
- `venda.id_usuario_registro` (FK opcional → `usuarios`): quem lançou a venda. `venda.id_usuario` continua sendo o vendedor responsável, que recebe a comissão.
- `usuarios.senha` passou a `select: false`.
- O esquema passou a ser versionado por **migrations** (`synchronize: false`, `migrationsRun: true`), com seeds de usuários, clientes e veículos.

**Regras**
- UC13: o administrador também registra vendas, mas precisa indicar um vendedor ativo como responsável. O desconto especial só gera aprovação quando quem registra é vendedor.
- UC16 e UC22: o vendedor vê apenas as próprias vendas e o próprio desempenho.
- UC12: a alteração manual de status só aceita `em_manutencao`, e veículos vendidos não podem ser editados nem ir para manutenção.
- UC01: o CPF passou a ser validado pelo dígito verificador também no backend (`IsCPF`).

**API (novos endpoints)**

| Endpoint | Perfis |
|---|---|
| `PATCH /usuarios/:id` (nome e/ou senha) | admin |
| `GET /relatorios/faturamento/csv` | admin, vendedor |
| `GET /relatorios/estoque` · `/estoque/csv` | admin, vendedor |
| `GET /relatorios/desempenho-vendedores` · `/csv` | admin, vendedor (o vendedor só vê a si mesmo) |
| `GET /auditoria` | admin |
| `GET /docs` (Swagger UI) · `GET /docs-json` (OpenAPI) | público |
