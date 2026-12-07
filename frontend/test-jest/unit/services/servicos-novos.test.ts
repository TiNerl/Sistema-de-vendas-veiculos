/**
 * Serviços HTTP adicionados na dev (vendas, relatórios, auditoria e edição de usuário).
 * O cliente `api` é substituído por um dublê para inspecionar URL, verbo, corpo e a
 * validação defensiva que os serviços fazem sobre as respostas.
 */
import { beforeEach, describe, expect, it } from '@jest/globals'
import { api } from '@/services/api'
import * as vendas from '@/services/vendas.service'
import * as relatorios from '@/services/relatorios.service'
import * as auditoria from '@/services/auditoria.service'
import * as usuarios from '@/services/usuarios.service'

jest.mock('@/services/api', () => ({
  api: { get: jest.fn(), post: jest.fn(), patch: jest.fn() },
}))
const http = api as unknown as Record<'get' | 'post' | 'patch', jest.Mock>
const responder = (verbo: 'get' | 'post' | 'patch', data: unknown, headers: Record<string, string> = {}) =>
  http[verbo].mockResolvedValue({ data, headers })

describe('vendas.service', () => {
  beforeEach(() => {
    for (const v of ['get', 'post', 'patch'] as const) responder(v, 'ok')
  })

  it('cadastra, lista com filtros, aprova e rejeita', async () => {
    const nova = { id_cliente: 1, id_veiculo: 2, forma_pagamento: 'pix' as const, percentual_desconto: 12 }
    await vendas.cadastrarVenda(nova)
    await vendas.listarVendas({ cliente_id: 1, dataInicio: '2026-11-01' })
    await vendas.aprovarVenda(5)
    await vendas.rejeitarVenda(6)
    expect(http.post).toHaveBeenCalledWith('/vendas', nova)
    expect(http.get).toHaveBeenCalledWith('/vendas', { params: { cliente_id: 1, dataInicio: '2026-11-01' } })
    expect(http.patch).toHaveBeenCalledWith('/vendas/5/aprovar')
    expect(http.patch).toHaveBeenCalledWith('/vendas/6/rejeitar')
  })
})

describe('usuarios.service – edição', () => {
  it('busca e atualiza com PATCH parcial', async () => {
    responder('get', { id_usuario: 3 })
    responder('patch', { id_usuario: 3, nome: 'Novo' })
    await expect(usuarios.buscarUsuario(3)).resolves.toEqual({ id_usuario: 3 })
    await usuarios.atualizarUsuario(3, { nome: 'Novo' })
    expect(http.get).toHaveBeenCalledWith('/usuarios/3')
    expect(http.patch).toHaveBeenCalledWith('/usuarios/3', { nome: 'Novo' })
  })
})

describe('auditoria.service', () => {
  const registro = {
    id: 1, ator: { id_usuario: 1, nome: 'Admin' }, acao: 'VENDA_APROVADA', recursoTipo: 'venda',
    recursoId: 5, detalhes: { statusAtual: 'concluida' }, criadaEm: '2026-12-01T10:00:00Z',
  }

  it('devolve registros válidos de GET /auditoria', async () => {
    responder('get', [registro, { ...registro, id: 2, detalhes: null }])
    await expect(auditoria.listarRegistrosAuditoria()).resolves.toHaveLength(2)
    expect(http.get).toHaveBeenCalledWith('/auditoria')
  })

  it.each([
    ['não é lista', { erro: true }],
    ['data inválida', [{ ...registro, criadaEm: 'ontem' }]],
    ['ator sem nome', [{ ...registro, ator: { id_usuario: 1 } }]],
    ['detalhes em lista', [{ ...registro, detalhes: [] }]],
  ])('recusa resposta em formato inesperado (%s)', async (_c, dados) => {
    responder('get', dados)
    await expect(auditoria.listarRegistrosAuditoria()).rejects.toThrow('formato inesperado')
  })
})

describe('relatorios.service', () => {
  it('faturamento aceita números como texto (driver pg devolve numeric como string)', async () => {
    const linha = { ano: '2026', mes: '11', quantidade_vendas: '2', faturamento_total: '190500.00' }
    responder('get', [linha])
    await expect(relatorios.obterRelatorioFaturamento({ dataInicio: '2026-01-01' })).resolves.toEqual([linha])
    expect(http.get).toHaveBeenCalledWith('/relatorios/faturamento', { params: { dataInicio: '2026-01-01' } })
  })

  it.each([
    ['faturamento', () => relatorios.obterRelatorioFaturamento(), [{ ano: '', mes: 1, quantidade_vendas: 1, faturamento_total: 1 }]],
    ['estoque', () => relatorios.obterRelatorioEstoque(), [{ status: 'perdido', quantidade_veiculos: 1, valor_total: 1 }]],
    ['desempenho', () => relatorios.obterRelatorioDesempenho(), [{ id_usuario: 1, quantidade_vendas: 1 }]],
  ])('%s: rejeita item malformado', async (nome, chamar, dados) => {
    responder('get', dados)
    await expect(chamar()).rejects.toThrow(`A resposta do relatório de ${nome} está em formato inesperado.`)
  })

  it('estoque exige números (não texto) e desempenho envia o filtro de vendedor', async () => {
    responder('get', [{ status: 'disponivel', quantidade_veiculos: 3, valor_total: 300000 }])
    await expect(relatorios.obterRelatorioEstoque()).resolves.toHaveLength(1)
    responder('get', [{ id_usuario: 2, nome_usuario: 'Ana', quantidade_vendas: '1', faturamento_total: '1', comissao_total: '0.03' }])
    await relatorios.obterRelatorioDesempenho({ id_usuario: 2 })
    expect(http.get).toHaveBeenLastCalledWith('/relatorios/desempenho-vendedores', { params: { id_usuario: 2 } })
  })

  describe('exportação CSV', () => {
    const csv = new Blob(['Ano,Mês\n2026,11\n'], { type: 'text/csv' })

    it('pede blob e usa o nome do Content-Disposition', async () => {
      responder('get', csv, { 'content-disposition': 'attachment; filename="faturamento-2026.csv"' })
      const arquivo = await relatorios.exportarRelatorioFaturamentoCsv({ dataFim: '2026-12-31' })
      expect(http.get).toHaveBeenCalledWith('/relatorios/faturamento/csv', {
        params: { dataFim: '2026-12-31' }, responseType: 'blob',
      })
      expect(arquivo).toEqual({ arquivo: csv, nomeArquivo: 'faturamento-2026.csv' })
    })

    it("decodifica filename*=UTF-8'' e remove caminhos (proteção contra path traversal)", async () => {
      responder('get', csv, { 'content-disposition': "attachment; filename*=UTF-8''..%2F..%2Fdesempenho%20nov.csv" })
      await expect(relatorios.exportarRelatorioDesempenhoCsv()).resolves.toMatchObject({ nomeArquivo: 'desempenho nov.csv' })
    })

    it('sem cabeçalho legível usa o nome padrão', async () => {
      responder('get', csv)
      await expect(relatorios.exportarRelatorioEstoqueCsv()).resolves.toMatchObject({ nomeArquivo: 'estoque.csv' })
    })

    it('recusa arquivo vazio ou que não seja Blob', async () => {
      responder('get', new Blob([]))
      await expect(relatorios.exportarRelatorioEstoqueCsv()).rejects.toThrow('não contém dados')
      responder('get', 'texto')
      await expect(relatorios.exportarRelatorioEstoqueCsv()).rejects.toThrow('formato inválido')
    })
  })
})
