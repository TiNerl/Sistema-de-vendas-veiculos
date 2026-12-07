/**
 * UC17/UC22 Relatórios (faturamento, estoque, desempenho e CSV) · UC21 Log de auditoria.
 */
import { beforeEach, describe, expect, it } from '@jest/globals'
import { flushPromises } from '@vue/test-utils'
import RelatoriosView from '@/views/RelatoriosView.vue'
import AuditoriaView from '@/views/AuditoriaView.vue'
import * as relatorios from '@/services/relatorios.service'
import { listarRegistrosAuditoria, type RegistroAuditoria } from '@/services/auditoria.service'
import { listarUsuarios } from '@/services/usuarios.service'
import { montar } from '../../support/montar'

jest.mock('@/services/relatorios.service', () => ({
  obterRelatorioFaturamento: jest.fn(), obterRelatorioEstoque: jest.fn(), obterRelatorioDesempenho: jest.fn(),
  exportarRelatorioFaturamentoCsv: jest.fn(), exportarRelatorioEstoqueCsv: jest.fn(), exportarRelatorioDesempenhoCsv: jest.fn(),
}))
jest.mock('@/services/auditoria.service', () => ({ listarRegistrosAuditoria: jest.fn() }))
jest.mock('@/services/usuarios.service', () => ({
  ...jest.requireActual('@/services/usuarios.service'),
  listarUsuarios: jest.fn(),
}))
const r = relatorios as unknown as Record<keyof typeof relatorios, jest.Mock>
const auditoriaMock = listarRegistrosAuditoria as jest.MockedFunction<typeof listarRegistrosAuditoria>
const usuariosMock = listarUsuarios as jest.MockedFunction<typeof listarUsuarios>
type W = Awaited<ReturnType<typeof montar>>['wrapper']
const botao = (w: W, texto: string) => w.findAll('button').find((b) => b.text().trim().startsWith(texto))!

describe('RelatoriosView', () => {
  beforeEach(() => {
    r.obterRelatorioFaturamento.mockResolvedValue([{ ano: '2026', mes: '11', quantidade_vendas: '2', faturamento_total: '190500.00' }])
    r.obterRelatorioEstoque.mockResolvedValue([
      { status: 'disponivel', quantidade_veiculos: 3, valor_total: 300000 },
      { status: 'vendido', quantidade_veiculos: 1, valor_total: 89990.5 },
    ])
    r.obterRelatorioDesempenho.mockResolvedValue([
      { id_usuario: 2, nome_usuario: 'Ana', quantidade_vendas: '3', faturamento_total: '300000', comissao_total: '9000' },
    ])
    r.exportarRelatorioFaturamentoCsv.mockResolvedValue({ arquivo: new Blob(['a']), nomeArquivo: 'faturamento.csv' })
    usuariosMock.mockResolvedValue([{ id_usuario: 2, nome: 'Ana', cpf: '52998224725', perfil: 'vendedor', ativo: true }])
    Object.assign(URL, { createObjectURL: jest.fn(() => 'blob:teste'), revokeObjectURL: jest.fn() })
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })

  it('carrega os três relatórios ao abrir; a lista de vendedores só para o administrador', async () => {
    await montar(RelatoriosView, { caminho: '/vendedor/relatorios', perfil: 'vendedor' })
    expect(r.obterRelatorioFaturamento).toHaveBeenCalled()
    expect(r.obterRelatorioEstoque).toHaveBeenCalled()
    expect(r.obterRelatorioDesempenho).toHaveBeenCalled()
    expect(usuariosMock).not.toHaveBeenCalled()

    await montar(RelatoriosView, { caminho: '/admin/relatorios', perfil: 'admin' })
    expect(usuariosMock).toHaveBeenCalledTimes(1)
  })

  it('mostra faturamento em reais e alterna para estoque e desempenho', async () => {
    const { wrapper } = await montar(RelatoriosView, { caminho: '/admin/relatorios', perfil: 'admin' })
    expect(wrapper.text()).toMatch(/R\$\s?190\.500,00/)

    await botao(wrapper, 'Posição de estoque').trigger('click')
    expect(botao(wrapper, 'Posição de estoque').attributes('aria-pressed')).toBe('true')
    expect(wrapper.text()).toMatch(/R\$\s?300\.000,00/)

    await botao(wrapper, 'Desempenho por vendedor').trigger('click')
    expect(wrapper.text()).toContain('Ana')
    expect(wrapper.text()).toMatch(/R\$\s?9\.000,00/)
  })

  it('aplica o período a faturamento e desempenho', async () => {
    const { wrapper } = await montar(RelatoriosView, { caminho: '/admin/relatorios', perfil: 'admin' })
    await wrapper.get('#relatorio-data-inicio').setValue('2026-11-01')
    await wrapper.get('#relatorio-data-fim').setValue('2026-11-30')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(r.obterRelatorioFaturamento).toHaveBeenLastCalledWith({ dataInicio: '2026-11-01', dataFim: '2026-11-30' })
    expect(r.obterRelatorioDesempenho).toHaveBeenLastCalledWith(expect.objectContaining({ dataInicio: '2026-11-01' }))
  })

  it('período invertido mostra erro e não consulta', async () => {
    const { wrapper } = await montar(RelatoriosView, { caminho: '/admin/relatorios', perfil: 'admin' })
    r.obterRelatorioFaturamento.mockClear()
    await wrapper.get('#relatorio-data-inicio').setValue('2026-12-01')
    await wrapper.get('#relatorio-data-fim').setValue('2026-11-01')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('#relatorio-erro-datas').text()).toBe('A data inicial não pode ser posterior à data final.')
    expect(r.obterRelatorioFaturamento).not.toHaveBeenCalled()
  })

  it('exportar CSV baixa o arquivo com o nome devolvido pela API', async () => {
    const { wrapper } = await montar(RelatoriosView, { caminho: '/admin/relatorios', perfil: 'admin' })
    await botao(wrapper, 'Exportar CSV').trigger('click')
    await flushPromises()
    expect(r.exportarRelatorioFaturamentoCsv).toHaveBeenCalled()
    expect(URL.createObjectURL).toHaveBeenCalled()
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled()
    expect(wrapper.get('[role="status"]').text()).toBe('O download do relatório CSV foi iniciado.')
  })

  it('mostra erro do relatório quando a API falha', async () => {
    r.obterRelatorioEstoque.mockRejectedValue(new Error('rede'))
    const { wrapper } = await montar(RelatoriosView, { caminho: '/admin/relatorios', perfil: 'admin' })
    await botao(wrapper, 'Posição de estoque').trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
  })
})

describe('AuditoriaView', () => {
  const registro = (extra: Partial<RegistroAuditoria>): RegistroAuditoria => ({
    id: 1, ator: { id_usuario: 1, nome: 'Admin Teste' }, acao: 'VENDA_APROVADA', recursoTipo: 'venda', recursoId: 55,
    detalhes: { statusAnterior: 'pendente', statusAtual: 'concluida' }, criadaEm: '2026-12-01T13:00:00Z', ...extra,
  })

  beforeEach(() => {
    auditoriaMock.mockResolvedValue([
      registro({}),
      registro({ id: 2, acao: 'USUARIO_CADASTRADO', recursoTipo: 'usuario', recursoId: 9, ator: { id_usuario: 3, nome: 'Outra Admin' }, detalhes: { nome: 'Carlos' } }),
      registro({ id: 3, acao: 'VEICULO_CADASTRADO', recursoTipo: 'veiculo', recursoId: 20, criadaEm: '2026-11-15T10:00:00Z', detalhes: { placa: 'ABC1D23' } }),
    ])
  })
  const linhas = (w: W) => w.findAll('tbody tr')

  it('lista as operações com rótulos em português', async () => {
    const { wrapper } = await montar(AuditoriaView, { caminho: '/admin/auditoria', perfil: 'admin' })
    expect(linhas(wrapper)).toHaveLength(3)
    expect(wrapper.text()).toContain('Venda aprovada')
    expect(wrapper.text()).toContain('Usuário cadastrado')
  })

  it('filtra por autor, ação e texto do recurso/detalhes', async () => {
    const { wrapper } = await montar(AuditoriaView, { caminho: '/admin/auditoria', perfil: 'admin' })
    await wrapper.get('#audit-user-filter').setValue('3')
    expect(linhas(wrapper)).toHaveLength(1)
    await wrapper.get('#audit-user-filter').setValue('')
    await wrapper.get('#audit-action-filter').setValue('VEICULO_CADASTRADO')
    expect(linhas(wrapper)).toHaveLength(1)
    await wrapper.get('#audit-action-filter').setValue('')
    await wrapper.get('#audit-resource-filter').setValue('abc1d23')
    expect(linhas(wrapper)).toHaveLength(1)
  })

  it('filtra por período e valida período invertido', async () => {
    const { wrapper } = await montar(AuditoriaView, { caminho: '/admin/auditoria', perfil: 'admin' })
    await wrapper.get('#audit-date-start').setValue('2026-12-01')
    expect(linhas(wrapper)).toHaveLength(2)
    await wrapper.get('#audit-date-end').setValue('2026-11-01')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.text()).toContain('A data inicial não pode ser posterior à data final.')
  })

  it('abre os detalhes da operação', async () => {
    const { wrapper } = await montar(AuditoriaView, { caminho: '/admin/auditoria', perfil: 'admin' })
    await wrapper.get('[aria-label="Ver detalhes da operação Venda aprovada #1"]').trigger('click')
    expect(wrapper.get('#audit-modal-title').text()).toBe('Venda aprovada')
    expect(wrapper.text()).toContain('concluida')
  })

  it('mostra erro e permite tentar novamente', async () => {
    auditoriaMock.mockRejectedValueOnce(new Error('A API retornou os registros de auditoria em formato inesperado.'))
    const { wrapper } = await montar(AuditoriaView, { caminho: '/admin/auditoria', perfil: 'admin' })
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    await wrapper.findAll('[role="alert"] button')[0]!.trigger('click')
    await flushPromises()
    expect(linhas(wrapper)).toHaveLength(3)
  })
})
