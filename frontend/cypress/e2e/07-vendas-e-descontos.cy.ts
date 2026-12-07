/**
 * E2E – UC13 Registrar venda, UC14 Solicitar desconto especial e UC15 Aprovar/Reprovar.
 * API simulada com cy.intercept (fixtures de clientes e veículos).
 */
const api = () => Cypress.expose('apiUrl') as string

const vendaPendente = {
  id_venda: 61, valor_veiculo: '145000.00', percentual_desconto: '15.00', valor_desconto: '21750.00',
  valor_final: '123250.00', forma_pagamento: 'financiamento', percentual_comissao: '3.00', valor_comissao: '3697.50',
  status: 'pendente', data_venda: '2026-12-07T13:00:00Z',
  cliente: { id_cliente: 10, nome: 'Maria da Silva' },
  veiculo: { id_veiculo: 7, marca: 'Toyota', modelo: 'Corolla', versao: 'XEi', placa: 'ABC1D23' },
  usuario: { id_usuario: 2, nome: 'Vendedora Teste' },
  registrado_por: { id_usuario: 2, nome: 'Vendedora Teste' },
}

describe('Registro de venda (vendedor)', () => {
  beforeEach(() => {
    cy.intercept('GET', `${api()}/clientes*`, { fixture: 'clientes.json' }).as('clientes')
    cy.intercept('GET', `${api()}/veiculos*`, { fixture: 'veiculos.json' }).as('veiculos')
  })

  it('oferece só veículos disponíveis e calcula o valor final antes de enviar', () => {
    cy.entrarComo('vendedor', '/vendedor/vendas')
    cy.wait(['@clientes', '@veiculos'])
    cy.get('#veiculo-venda option').should('have.length', 2) // "Selecione" + 1 disponível
    cy.get('#veiculo-venda').select('7')
    cy.get('#desconto-venda').clear().type('5')
    cy.get('[aria-label="Resumo financeiro da venda"]').should('contain', '137.750,00')
  })

  it('venda sem desconto especial é registrada e o responsável vem do token', () => {
    cy.intercept('POST', `${api()}/vendas`, {
      statusCode: 201, body: { ...vendaPendente, id_venda: 60, status: 'concluida', percentual_desconto: '0.00', valor_final: '145000.00' },
    }).as('registrar')
    cy.entrarComo('vendedor', '/vendedor/vendas')
    cy.wait(['@clientes', '@veiculos'])
    cy.get('#cliente-venda').select('10')
    cy.get('#veiculo-venda').select('7')
    cy.get('#forma-pagamento').select('pix')
    cy.contains('button', 'Registrar venda').click()

    cy.wait('@registrar').its('request.body').should('deep.equal', {
      id_cliente: 10, id_veiculo: 7, forma_pagamento: 'pix', percentual_desconto: 0,
    })
    cy.contains('[role="status"]', 'Venda #60 registrada com sucesso').should('be.visible')
  })

  it('desconto especial gera solicitação pendente', () => {
    cy.intercept('POST', `${api()}/vendas`, { statusCode: 201, body: vendaPendente }).as('registrar')
    cy.entrarComo('vendedor', '/vendedor/vendas')
    cy.wait(['@clientes', '@veiculos'])
    cy.get('#cliente-venda').select('10')
    cy.get('#veiculo-venda').select('7')
    cy.get('#forma-pagamento').select('financiamento')
    cy.get('#desconto-venda').clear().type('15')
    cy.contains('button', 'Registrar venda').click()
    cy.wait('@registrar').its('request.body.percentual_desconto').should('eq', 15)
    cy.contains('[role="status"]', 'Solicitação de desconto da venda #61 enviada para aprovação.').should('be.visible')
  })

  it('conflito de concorrência (veículo vendido por outro) é exibido', () => {
    cy.intercept('POST', `${api()}/vendas`, {
      statusCode: 409, body: { statusCode: 409, message: 'O veículo não está mais disponível para venda', error: 'Conflict' },
    })
    cy.entrarComo('vendedor', '/vendedor/vendas')
    cy.wait(['@clientes', '@veiculos'])
    cy.get('#cliente-venda').select('10')
    cy.get('#veiculo-venda').select('7')
    cy.contains('button', 'Registrar venda').click()
    cy.get('[role="alert"]').should('have.text', 'O veículo não está mais disponível para venda')
  })
})

describe('Aprovação de descontos (administrador)', () => {
  beforeEach(() => {
    cy.intercept('GET', `${api()}/vendas*`, { body: [vendaPendente] }).as('vendas')
  })

  it('aprova a venda pendente após confirmar', () => {
    cy.intercept('PATCH', `${api()}/vendas/61/aprovar`, { body: { ...vendaPendente, status: 'concluida' } }).as('aprovar')
    cy.entrarComo('admin', '/admin/descontos')
    cy.wait('@vendas')
    cy.contains('h1', 'Aprovação de descontos')
    cy.contains('tbody tr', 'Maria da Silva').contains('button', 'Aprovar').click()
    cy.get('[role="dialog"]').should('contain', '#61').find('button').last().click()
    cy.wait('@aprovar')
    cy.contains('[role="status"]', 'Venda #61 aprovada com sucesso.').should('be.visible')
  })

  it('reprova a venda pendente', () => {
    cy.intercept('PATCH', `${api()}/vendas/61/rejeitar`, { body: { ...vendaPendente, status: 'cancelada' } }).as('rejeitar')
    cy.entrarComo('admin', '/admin/descontos')
    cy.wait('@vendas')
    cy.contains('tbody tr', 'Maria da Silva').contains('button', 'Reprovar').click()
    cy.get('[role="dialog"]').find('button').last().click()
    cy.wait('@rejeitar')
    cy.contains('[role="status"]', 'Venda #61 reprovada com sucesso.').should('be.visible')
  })

  it('vendedor não acessa a fila de aprovação nem por URL direta', () => {
    cy.entrarComo('vendedor', '/admin/descontos')
    cy.location('pathname').should('eq', '/vendedor')
  })
})

export {}
