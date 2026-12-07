/**
 * UC13 Registrar venda · UC14 Solicitar desconto · UC15 Aprovar/Reprovar desconto
 * UC16 Histórico de vendas · UC04b Editar usuário.
 */
import { beforeEach, describe, expect, it } from '@jest/globals'
import { flushPromises } from '@vue/test-utils'
import CadastrarVendaView from '@/views/CadastrarVendaView.vue'
import SolicitacoesDescontoView from '@/views/SolicitacoesDescontoView.vue'
import HistoricoVendasView from '@/views/HistoricoVendasView.vue'
import EditarUsuarioView from '@/views/EditarUsuarioView.vue'
import { listarClientes, type Cliente } from '@/services/clientes.service'
import { listarVeiculos } from '@/services/veiculos.service'
import { aprovarVenda, cadastrarVenda, listarVendas, rejeitarVenda, type VendaRegistrada } from '@/services/vendas.service'
import { atualizarUsuario, buscarUsuario, listarUsuarios, type Usuario } from '@/services/usuarios.service'
import type { Veiculo } from '@/types/veiculo'
import { erroApi, montar } from '../../support/montar'

jest.mock('@/services/clientes.service', () => ({ listarClientes: jest.fn() }))
jest.mock('@/services/veiculos.service', () => ({ listarVeiculos: jest.fn() }))
jest.mock('@/services/vendas.service', () => ({
  cadastrarVenda: jest.fn(), listarVendas: jest.fn(), aprovarVenda: jest.fn(), rejeitarVenda: jest.fn(),
}))
jest.mock('@/services/usuarios.service', () => ({
  ...jest.requireActual('@/services/usuarios.service'),
  listarUsuarios: jest.fn(), buscarUsuario: jest.fn(), atualizarUsuario: jest.fn(),
}))
const m = {
  clientes: listarClientes as jest.MockedFunction<typeof listarClientes>,
  veiculos: listarVeiculos as jest.MockedFunction<typeof listarVeiculos>,
  cadastrar: cadastrarVenda as jest.MockedFunction<typeof cadastrarVenda>,
  listar: listarVendas as jest.MockedFunction<typeof listarVendas>,
  aprovar: aprovarVenda as jest.MockedFunction<typeof aprovarVenda>,
  rejeitar: rejeitarVenda as jest.MockedFunction<typeof rejeitarVenda>,
  usuarios: listarUsuarios as jest.MockedFunction<typeof listarUsuarios>,
  buscarUsuario: buscarUsuario as jest.MockedFunction<typeof buscarUsuario>,
  atualizarUsuario: atualizarUsuario as jest.MockedFunction<typeof atualizarUsuario>,
}

const cliente = (extra: Partial<Cliente> = {}): Cliente => ({
  id_cliente: 10, nome: 'Maria da Silva', cpf: '39053344705', email: 'maria@exemplo.com', telefone: '84999990000',
  endereco: 'Rua A, 1', cidade: 'Natal', estado: 'RN', cep: '59000000', documento: 'RG123', ativo: true,
  data_criacao: '2026-11-01T10:00:00Z', atualizado_em: '2026-11-01T10:00:00Z', ...extra,
})
const veiculo = (extra: Partial<Veiculo> = {}): Veiculo => ({
  id_veiculo: 7, marca: 'Toyota', modelo: 'Corolla', versao: 'XEi', ano: 2024, cor: 'Prata', quilometragem: 0,
  combustivel: 'flex', cambio: 'automatico', placa: 'ABC1D23', chassi: '9BWZZZ377VT004251', renavam: '12345678901',
  preco: '100000.00', status: 'disponivel', ...extra,
})
const venda = (extra: Partial<VendaRegistrada> = {}): VendaRegistrada => ({
  id_venda: 55, valor_veiculo: '100000.00', percentual_desconto: '15.00', valor_desconto: '15000.00',
  valor_final: '85000.00', forma_pagamento: 'pix', percentual_comissao: '3.00', valor_comissao: '2550.00',
  status: 'pendente', data_venda: '2026-12-01T13:00:00Z',
  cliente: { id_cliente: 10, nome: 'Maria da Silva' },
  veiculo: { id_veiculo: 7, marca: 'Toyota', modelo: 'Corolla', versao: 'XEi', placa: 'ABC1D23' },
  usuario: { id_usuario: 2, nome: 'Vendedora Teste' }, registrado_por: { id_usuario: 2, nome: 'Vendedora Teste' },
  ...extra,
})
const vendedores: Usuario[] = [
  { id_usuario: 1, nome: 'Admin', cpf: '11144477735', perfil: 'admin', ativo: true },
  { id_usuario: 2, nome: 'Ana Ativa', cpf: '52998224725', perfil: 'vendedor', ativo: true },
  { id_usuario: 3, nome: 'Bruno Inativo', cpf: '39053344705', perfil: 'vendedor', ativo: false },
]
type W = Awaited<ReturnType<typeof montar>>['wrapper']
const opcoes = (w: W, sel: string) => w.findAll(`${sel} option`).map((o) => o.text())
const botao = (w: W, texto: string) => w.findAll('button').find((b) => b.text().trim() === texto)!

describe('CadastrarVendaView (UC13/UC14)', () => {
  beforeEach(() => {
    m.clientes.mockResolvedValue([cliente(), cliente({ id_cliente: 11, nome: 'João Inativo', ativo: false })])
    m.veiculos.mockResolvedValue([veiculo(), veiculo({ id_veiculo: 8, placa: 'VND0A00', status: 'vendido' })])
    m.usuarios.mockResolvedValue(vendedores)
    m.cadastrar.mockResolvedValue(venda({ id_venda: 60, status: 'concluida', valor_final: '95000.00' }))
  })

  it('oferece apenas clientes ativos e veículos disponíveis', async () => {
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/vendedor/vendas', perfil: 'vendedor' })
    expect(opcoes(wrapper, '#cliente-venda').join()).not.toContain('João Inativo')
    expect(opcoes(wrapper, '#veiculo-venda').join()).not.toContain('VND0A00')
    expect(m.usuarios).not.toHaveBeenCalled()
    expect(wrapper.find('#vendedor-responsavel').exists()).toBe(false)
  })

  it('mostra o resumo financeiro em tempo real (preço, desconto e valor final)', async () => {
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/vendedor/vendas', perfil: 'vendedor' })
    await wrapper.get('#veiculo-venda').setValue('7')
    await wrapper.get('#desconto-venda').setValue('5')
    expect(wrapper.get('[aria-label="Resumo financeiro da venda"]').text()).toMatch(/R\$\s?95\.000,00/)
  })

  it('vendedor registra a venda sem informar responsável (vem do token)', async () => {
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/vendedor/vendas', perfil: 'vendedor' })
    await wrapper.get('#cliente-venda').setValue('10')
    await wrapper.get('#veiculo-venda').setValue('7')
    await wrapper.get('#forma-pagamento').setValue('pix')
    await wrapper.get('#desconto-venda').setValue('5')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(m.cadastrar).toHaveBeenCalledWith({ id_cliente: 10, id_veiculo: 7, forma_pagamento: 'pix', percentual_desconto: 5 })
    expect(wrapper.get('[role="status"]').text()).toMatch(/Venda #60 registrada com sucesso\. Valor final: R\$\s?95\.000,00\./)
  })

  it('venda pendente (desconto especial) informa que foi enviada para aprovação', async () => {
    m.cadastrar.mockResolvedValue(venda({ id_venda: 61, status: 'pendente' }))
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/vendedor/vendas', perfil: 'vendedor' })
    await wrapper.get('#cliente-venda').setValue('10')
    await wrapper.get('#veiculo-venda').setValue('7')
    await wrapper.get('#desconto-venda').setValue('15')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toBe('Solicitação de desconto da venda #61 enviada para aprovação.')
  })

  it('administrador escolhe o vendedor responsável entre os vendedores ATIVOS', async () => {
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/admin/vendas/cadastrar', perfil: 'admin' })
    const nomes = opcoes(wrapper, '#vendedor-responsavel')
    expect(nomes).toContain('Ana Ativa')
    expect(nomes.join()).not.toMatch(/Bruno Inativo|Admin/)

    await wrapper.get('#cliente-venda').setValue('10')
    await wrapper.get('#veiculo-venda').setValue('7')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toBe('Selecione um vendedor responsável.')
    expect(m.cadastrar).not.toHaveBeenCalled()

    await wrapper.get('#vendedor-responsavel').setValue('2')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(m.cadastrar).toHaveBeenCalledWith(expect.objectContaining({ id_usuario_responsavel: 2 }))
  })

  it.each([
    ['sem cliente/veículo', {}, 'Selecione um cliente e um veículo disponível.'],
    ['desconto acima de 100%', { desconto: '120' }, 'O desconto deve estar entre 0% e 100%.'],
  ])('valida %s antes de enviar', async (_c, extra: { desconto?: string }, mensagem) => {
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/vendedor/vendas', perfil: 'vendedor' })
    if (extra.desconto) {
      await wrapper.get('#cliente-venda').setValue('10')
      await wrapper.get('#veiculo-venda').setValue('7')
      await wrapper.get('#desconto-venda').setValue(extra.desconto)
    }
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toBe(mensagem)
    expect(m.cadastrar).not.toHaveBeenCalled()
  })

  it('exibe o conflito da API (veículo vendido por outra pessoa no meio do processo)', async () => {
    m.cadastrar.mockRejectedValue(erroApi(409, 'O veículo não está mais disponível para venda'))
    const { wrapper } = await montar(CadastrarVendaView, { caminho: '/vendedor/vendas', perfil: 'vendedor' })
    await wrapper.get('#cliente-venda').setValue('10')
    await wrapper.get('#veiculo-venda').setValue('7')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toBe('O veículo não está mais disponível para venda')
  })
})

describe('SolicitacoesDescontoView (UC15)', () => {
  beforeEach(() => {
    m.listar.mockResolvedValue([venda(), venda({ id_venda: 56, status: 'concluida', percentual_desconto: '5.00' })])
    m.aprovar.mockResolvedValue(venda({ status: 'concluida' }))
    m.rejeitar.mockResolvedValue(venda({ status: 'cancelada' }))
  })

  it('administrador vê só as vendas pendentes', async () => {
    const { wrapper } = await montar(SolicitacoesDescontoView, { caminho: '/admin/descontos', perfil: 'admin' })
    expect(wrapper.get('h1').text()).toBe('Aprovação de descontos')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    expect(wrapper.get('tbody').text()).toContain('Maria da Silva')
  })

  it.each([
    ['Aprovar', 'aprovar', 'Venda #55 aprovada com sucesso.'],
    ['Reprovar', 'rejeitar', 'Venda #55 reprovada com sucesso.'],
  ] as const)('%s pede confirmação, chama a API e recarrega a fila', async (acao, servico, mensagem) => {
    const { wrapper } = await montar(SolicitacoesDescontoView, { caminho: '/admin/descontos', perfil: 'admin' })
    await botao(wrapper, acao).trigger('click')
    expect(wrapper.get('[role="dialog"]').text()).toContain('#55')

    const confirmar = wrapper.findAll('[role="dialog"] button').at(-1)!
    await confirmar.trigger('click')
    await flushPromises()

    expect(m[servico]).toHaveBeenCalledWith(55)
    expect(wrapper.get('[role="status"]').text()).toBe(mensagem)
    expect(m.listar).toHaveBeenCalledTimes(2)
  })

  it('mostra o erro da API e mantém a decisão aberta', async () => {
    m.aprovar.mockRejectedValue(erroApi(409, 'O veículo não está mais reservado'))
    const { wrapper } = await montar(SolicitacoesDescontoView, { caminho: '/admin/descontos', perfil: 'admin' })
    await botao(wrapper, 'Aprovar').trigger('click')
    await wrapper.findAll('[role="dialog"] button').at(-1)!.trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('O veículo não está mais reservado')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
  })

  it('vendedor acompanha as próprias solicitações, sem botões de decisão', async () => {
    const { wrapper } = await montar(SolicitacoesDescontoView, { caminho: '/vendedor/solicitacoes', perfil: 'vendedor' })
    expect(wrapper.get('h1').text()).toBe('Minhas solicitações')
    expect(wrapper.text()).toContain('Pendente')
    expect(wrapper.findAll('button').some((b) => b.text().trim() === 'Aprovar')).toBe(false)
  })
})

describe('HistoricoVendasView (UC16)', () => {
  beforeEach(() => {
    m.listar.mockResolvedValue([venda({ status: 'concluida' })])
    m.clientes.mockResolvedValue([cliente()])
  })

  it('aplica o filtro de cliente vindo da URL (?cliente_id=10)', async () => {
    await montar(HistoricoVendasView, { caminho: '/admin/vendas?cliente_id=10', padrao: '/admin/vendas', perfil: 'admin' })
    expect(m.listar).toHaveBeenCalledWith(expect.objectContaining({ cliente_id: 10 }))
  })

  it('lista as vendas com status legível e valores em reais', async () => {
    const { wrapper } = await montar(HistoricoVendasView, { caminho: '/admin/vendas', perfil: 'admin' })
    const texto = wrapper.text()
    expect(texto).toContain('Concluída')
    expect(texto).toMatch(/R\$\s?85\.000,00/)
  })

  it('valida período invertido sem consultar a API', async () => {
    const { wrapper } = await montar(HistoricoVendasView, { caminho: '/admin/vendas', perfil: 'admin' })
    m.listar.mockClear()
    const datas = wrapper.findAll('input[type="date"]')
    await datas[0]!.setValue('2026-12-31')
    await datas[1]!.setValue('2026-12-01')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('A data inicial não pode ser posterior à data final.')
    expect(m.listar).not.toHaveBeenCalled()
  })
})

describe('EditarUsuarioView (UC04b)', () => {
  const editar = () =>
    montar(EditarUsuarioView, { caminho: '/admin/usuarios/2/editar', padrao: '/admin/usuarios/:id/editar', perfil: 'admin' })

  beforeEach(() => {
    m.buscarUsuario.mockResolvedValue(vendedores[1]!)
    m.atualizarUsuario.mockResolvedValue(vendedores[1]!)
  })

  it('carrega o usuário; CPF e perfil são apenas leitura', async () => {
    const { wrapper } = await editar()
    expect(m.buscarUsuario).toHaveBeenCalledWith(2)
    expect((wrapper.get('#usuario-nome').element as HTMLInputElement).value).toBe('Ana Ativa')
    expect(wrapper.get('#usuario-cpf').attributes()).toHaveProperty('readonly')
  })

  it('sem nenhuma alteração não chama a API', async () => {
    const { wrapper } = await editar()
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('Altere o nome ou informe uma nova senha antes de salvar.')
    expect(m.atualizarUsuario).not.toHaveBeenCalled()
  })

  it('envia apenas os campos alterados', async () => {
    const { wrapper } = await editar()
    await wrapper.get('#usuario-nome').setValue('  Ana Souza ')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(m.atualizarUsuario).toHaveBeenCalledWith(2, { nome: 'Ana Souza' })
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
  })

  it('nova senha exige confirmação igual', async () => {
    const { wrapper } = await editar()
    await wrapper.get('#usuario-senha').setValue('novaSenha1')
    await wrapper.get('#usuario-confirmar-senha').setValue('outra123')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('As senhas não coincidem.')
    expect(m.atualizarUsuario).not.toHaveBeenCalled()

    await wrapper.get('#usuario-confirmar-senha').setValue('novaSenha1')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(m.atualizarUsuario).toHaveBeenCalledWith(2, { senha: 'novaSenha1' })
  })

  it('id inválido na URL não consulta a API', async () => {
    const { wrapper } = await montar(EditarUsuarioView, {
      caminho: '/admin/usuarios/abc/editar', padrao: '/admin/usuarios/:id/editar', perfil: 'admin',
    })
    expect(m.buscarUsuario).not.toHaveBeenCalled()
    expect(wrapper.get('[role="alert"]').text()).toContain('O identificador do usuário é inválido.')
  })
})
