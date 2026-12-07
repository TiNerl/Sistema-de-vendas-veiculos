/**
 * UC17 – Relatório de faturamento por período (RF-REL-01)
 * UC22 – Relatórios de estoque (RF-REL-02) e desempenho por vendedor (RF-REL-03, RF-USU-07),
 *        com exportação CSV (RF-REL-05).
 */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RelatoriosService } from '../../../src/modules/relatorios/relatorios.service';
import { Usuario } from '../../../src/modules/usuarios/usuario.entity';
import { Veiculo } from '../../../src/modules/veiculos/veiculo.entity';
import { Venda } from '../../../src/modules/vendas/venda.entity';
import { criarRepositorioMock, type RepositorioMock } from '../../helpers/mocks';

const ADMIN = { id: 1, perfil: 'admin' };
const VENDEDOR = { id: 2, perfil: 'vendedor' };
/** Remove o BOM (﻿) que o CSV recebe para o Excel reconhecer UTF-8. */
const semBom = (csv: string) => csv.replace(/^﻿/, '');

describe('RelatoriosService', () => {
  let vendas: RepositorioMock;
  let veiculos: RepositorioMock;
  let usuarios: RepositorioMock;
  let service: RelatoriosService;

  beforeEach(async () => {
    vendas = criarRepositorioMock();
    veiculos = criarRepositorioMock();
    usuarios = criarRepositorioMock();
    const modulo = await Test.createTestingModule({
      providers: [
        RelatoriosService,
        { provide: getRepositoryToken(Venda), useValue: vendas },
        { provide: getRepositoryToken(Veiculo), useValue: veiculos },
        { provide: getRepositoryToken(Usuario), useValue: usuarios },
      ],
    }).compile();
    service = modulo.get(RelatoriosService);
  });

  describe('faturamento', () => {
    it('considera apenas vendas CONCLUÍDAS (pendentes e canceladas não são faturamento)', async () => {
      await service.gerarRelatorioFaturamento({});

      expect(vendas.qb.where).toHaveBeenCalledWith('venda.status = :status', { status: 'concluida' });
      expect(vendas.qb.andWhere).not.toHaveBeenCalled();
    });

    it('agrega quantidade e soma do valor final por ano/mês, em ordem cronológica', async () => {
      const linhas = [
        { ano: '2026', mes: '10', quantidade_vendas: '4', faturamento_total: '412000.00' },
        { ano: '2026', mes: '11', quantidade_vendas: '2', faturamento_total: '190500.00' },
      ];
      vendas.qb.getRawMany.mockResolvedValue(linhas);

      await expect(service.gerarRelatorioFaturamento({})).resolves.toEqual(linhas);
      expect(vendas.qb.select).toHaveBeenCalledWith('EXTRACT(YEAR FROM venda.data_venda)', 'ano');
      expect(vendas.qb.addSelect.mock.calls).toEqual([
        ['EXTRACT(MONTH FROM venda.data_venda)', 'mes'],
        ['COUNT(venda.id_venda)', 'quantidade_vendas'],
        ['SUM(venda.valor_final)', 'faturamento_total'],
      ]);
      expect(vendas.qb.groupBy).toHaveBeenCalledWith('ano');
      expect(vendas.qb.addGroupBy).toHaveBeenCalledWith('mes');
      expect(vendas.qb.orderBy).toHaveBeenCalledWith('ano', 'ASC');
      expect(vendas.qb.addOrderBy).toHaveBeenCalledWith('mes', 'ASC');
    });

    it('aplica só a data inicial quando a final não é informada', async () => {
      await service.gerarRelatorioFaturamento({ dataInicio: '2026-01-01' });

      expect(vendas.qb.andWhere).toHaveBeenCalledTimes(1);
      expect(vendas.qb.andWhere).toHaveBeenCalledWith('venda.data_venda >= :dataInicio', { dataInicio: '2026-01-01' });
    });

    it('a data final é inclusiva (menor que o dia seguinte)', async () => {
      await service.gerarRelatorioFaturamento({ dataFim: '2026-01-31' });

      expect(vendas.qb.andWhere).toHaveBeenCalledWith("venda.data_venda < (:dataFim::date + INTERVAL '1 day')", {
        dataFim: '2026-01-31',
      });
    });

    it('rejeita período invertido com 400 sem consultar o banco', async () => {
      await expect(
        service.gerarRelatorioFaturamento({ dataInicio: '2026-03-01', dataFim: '2026-02-01' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(vendas.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('exporta CSV com BOM UTF-8, cabeçalhos em português e uma linha por mês', async () => {
      vendas.qb.getRawMany.mockResolvedValue([
        { ano: '2026', mes: '11', quantidade_vendas: '2', faturamento_total: '190500.00' },
      ]);

      const csv = await service.exportarRelatorioFaturamentoCsv({});

      expect(csv.startsWith('﻿')).toBe(true);
      expect(semBom(csv).trim().split('\n')).toEqual([
        'Ano,Mês,Quantidade de vendas,Faturamento total',
        '2026,11,2,190500.00',
      ]);
    });
  });

  describe('estoque', () => {
    it('devolve os 4 status sempre, com zero para os que não têm veículos, e converte para número', async () => {
      veiculos.qb.getRawMany.mockResolvedValue([
        { status: 'disponivel', quantidade_veiculos: '3', valor_total: '300000.00' },
        { status: 'vendido', quantidade_veiculos: '1', valor_total: '89990.50' },
      ]);

      await expect(service.gerarRelatorioEstoque()).resolves.toEqual([
        { status: 'disponivel', quantidade_veiculos: 3, valor_total: 300000 },
        { status: 'reservado', quantidade_veiculos: 0, valor_total: 0 },
        { status: 'vendido', quantidade_veiculos: 1, valor_total: 89990.5 },
        { status: 'em_manutencao', quantidade_veiculos: 0, valor_total: 0 },
      ]);
      expect(veiculos.qb.groupBy).toHaveBeenCalledWith('veiculo.status');
    });

    it('exporta CSV do estoque', async () => {
      const csv = semBom(await service.exportarRelatorioEstoqueCsv()).trim().split('\n');

      expect(csv[0]).toBe('Status,Quantidade de veículos,Valor total');
      expect(csv).toHaveLength(5);
      expect(csv[1]).toBe('disponivel,0,0');
    });
  });

  describe('desempenho por vendedor', () => {
    it('considera só vendedores e só vendas concluídas (no LEFT JOIN, para listar quem não vendeu)', async () => {
      await service.gerarRelatorioDesempenhoVendedores({}, ADMIN);

      expect(usuarios.qb.leftJoin).toHaveBeenCalledWith(
        Venda,
        'venda',
        'venda.id_usuario = usuario.id_usuario AND venda.status = :status',
        { status: 'concluida' },
      );
      expect(usuarios.qb.where).toHaveBeenCalledWith('usuario.perfil = :perfil', { perfil: 'vendedor' });
      expect(usuarios.qb.addSelect).toHaveBeenCalledWith('COALESCE(SUM(venda.valor_comissao), 0)', 'comissao_total');
      expect(usuarios.qb.orderBy).toHaveBeenCalledWith('quantidade_vendas', 'DESC');
    });

    it('vendedor só vê o próprio desempenho, mesmo que peça outro id (RF-USU-07)', async () => {
      await service.gerarRelatorioDesempenhoVendedores({ id_usuario: 9 }, VENDEDOR);

      expect(usuarios.qb.andWhere).toHaveBeenCalledTimes(1);
      expect(usuarios.qb.andWhere).toHaveBeenCalledWith('usuario.id_usuario = :id_usuario', { id_usuario: 2 });
    });

    it('administrador pode filtrar por um vendedor', async () => {
      await service.gerarRelatorioDesempenhoVendedores({ id_usuario: 9 }, ADMIN);
      expect(usuarios.qb.andWhere).toHaveBeenCalledWith('usuario.id_usuario = :id_usuario', { id_usuario: 9 });
    });

    it('rejeita período invertido com 400', async () => {
      await expect(
        service.gerarRelatorioDesempenhoVendedores({ dataInicio: '2026-12-01', dataFim: '2026-11-01' }, ADMIN),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    /**
     * DEF-13 — Filtro de período remove vendedores sem vendas no período.
     * O período é aplicado no WHERE (`venda.data_venda >= ...`) e não na condição do
     * LEFT JOIN. Para quem não vendeu, `venda.data_venda` é NULL e a linha é descartada:
     * o relatório deixa de mostrar vendedores com 0 vendas justamente quando há filtro de data.
     */
    it.failing('[DEF-13] o período deve ser aplicado na condição do LEFT JOIN, não no WHERE', async () => {
      await service.gerarRelatorioDesempenhoVendedores({ dataInicio: '2026-11-01' }, ADMIN);

      expect(usuarios.qb.andWhere).not.toHaveBeenCalledWith(
        expect.stringContaining('venda.data_venda'),
        expect.anything(),
      );
    });

    it('exporta CSV com as colunas de comissão', async () => {
      usuarios.qb.getRawMany.mockResolvedValue([
        { id_usuario: 2, nome_usuario: 'Ana', quantidade_vendas: '3', faturamento_total: '300000.00', comissao_total: '9000.00' },
      ]);

      const linhas = semBom(await service.exportarRelatorioDesempenhoVendedoresCsv({}, ADMIN)).trim().split('\n');

      expect(linhas).toEqual([
        'ID do vendedor,Nome do vendedor,Quantidade de vendas,Faturamento total,Comissão total',
        '2,Ana,3,300000.00,9000.00',
      ]);
    });
  });
});
