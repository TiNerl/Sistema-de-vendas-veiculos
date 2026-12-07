/**
 * UC09 – Cadastrar veículo (RF-EST-01, RF-EST-04) | UC10 – Consultar estoque com filtros (RF-EST-06)
 * UC11 – Editar veículo (RF-EST-02) | UC12 – Alterar status do veículo (RF-EST-03, RF-USU-14)
 * RNF007 – cadastro de veículo gera registro de auditoria.
 */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, ILike, Not } from 'typeorm';
import { Auditoria } from '../../../src/modules/auditoria/auditoria.entity';
import { Veiculo } from '../../../src/modules/veiculos/veiculo.entity';
import { StatusVeiculo } from '../../../src/modules/veiculos/veiculo-status.enum';
import { VeiculosService } from '../../../src/modules/veiculos/veiculos.service';
import {
  criarDataSourceMock,
  criarRepositorioMock,
  type DataSourceMock,
  type RepositorioMock,
} from '../../helpers/mocks';
import { dadosVeiculo, umVeiculo } from '../../helpers/fabricas';

const ATOR = 1;

describe('VeiculosService', () => {
  let repo: RepositorioMock;
  let ds: DataSourceMock;
  let service: VeiculosService;

  beforeEach(async () => {
    repo = criarRepositorioMock();
    ds = criarDataSourceMock();
    ds.manager.save.mockImplementation(async (_e: unknown, v: unknown) => ({ id_veiculo: 20, ...(v as object) }));
    const modulo = await Test.createTestingModule({
      providers: [
        VeiculosService,
        { provide: getRepositoryToken(Veiculo), useValue: repo },
        { provide: DataSource, useValue: ds },
      ],
    }).compile();
    service = modulo.get(VeiculosService);
  });

  describe('cadastrar', () => {
    it('cria sempre com status "disponivel" e preço com 2 casas decimais', async () => {
      const criado = await service.cadastrar(dadosVeiculo({ preco: 89990.5 }), ATOR);

      expect(criado).toMatchObject({ preco: '89990.50', status: StatusVeiculo.DISPONIVEL, placa: 'ABC1D23' });
      expect(ds.manager.save).toHaveBeenCalledTimes(1);
    });

    it('verifica unicidade de placa, chassi e RENAVAM numa única consulta', async () => {
      const dto = dadosVeiculo();
      await service.cadastrar(dto, ATOR);

      expect(ds.manager.findOne).toHaveBeenCalledWith(Veiculo, {
        where: [{ placa: dto.placa }, { chassi: dto.chassi }, { renavam: dto.renavam }],
      });
    });

    it('registra VEICULO_CADASTRADO na auditoria dentro da mesma transação', async () => {
      await service.cadastrar(dadosVeiculo(), ATOR);

      expect(ds.transaction).toHaveBeenCalledTimes(1);
      expect(ds.manager.insert).toHaveBeenCalledWith(Auditoria, {
        ator: { id_usuario: ATOR },
        acao: 'VEICULO_CADASTRADO',
        recursoTipo: 'veiculo',
        recursoId: 20,
        detalhes: { marca: 'Toyota', modelo: 'Corolla', ano: 2024, placa: 'ABC1D23' },
      });
    });

    it('recusa identificador duplicado com 409, sem gravar veículo nem auditoria', async () => {
      ds.manager.findOne.mockResolvedValue(umVeiculo());

      await expect(service.cadastrar(dadosVeiculo(), ATOR)).rejects.toThrow(
        new ConflictException('Placa, chassi ou RENAVAM já cadastrado'),
      );
      expect(ds.manager.save).not.toHaveBeenCalled();
      expect(ds.manager.insert).not.toHaveBeenCalled();
    });
  });

  describe('filtrar (filtros do estoque)', () => {
    it('sem filtros, não adiciona condições e ordena do mais recente para o mais antigo', async () => {
      repo.qb.getMany.mockResolvedValue([umVeiculo()]);

      await expect(service.filtrar({})).resolves.toHaveLength(1);
      expect(repo.createQueryBuilder).toHaveBeenCalledWith('veiculo');
      expect(repo.qb.andWhere).not.toHaveBeenCalled();
      expect(repo.qb.orderBy).toHaveBeenCalledWith('veiculo.id_veiculo', 'DESC');
    });

    it('combina todos os filtros, com marca/modelo aparados e sem diferenciar maiúsculas', async () => {
      await service.filtrar({
        marca: '  toyo ',
        modelo: 'cor',
        precoMin: 50000,
        precoMax: 150000,
        ano: 2024,
        combustivel: 'flex',
        status: StatusVeiculo.DISPONIVEL,
      });

      expect(repo.qb.andWhere.mock.calls).toEqual([
        [{ marca: ILike('%toyo%') }],
        [{ modelo: ILike('%cor%') }],
        ['veiculo.preco >= :precoMin', { precoMin: 50000 }],
        ['veiculo.preco <= :precoMax', { precoMax: 150000 }],
        ['veiculo.ano = :ano', { ano: 2024 }],
        ['veiculo.combustivel = :combustivel', { combustivel: 'flex' }],
        ['veiculo.status = :status', { status: StatusVeiculo.DISPONIVEL }],
      ]);
    });

    it('marca/modelo só com espaços são ignorados', async () => {
      await service.filtrar({ marca: '   ', modelo: '' });
      expect(repo.qb.andWhere).not.toHaveBeenCalled();
    });

    it('faixa de ano com anoMin/anoMax (contrato do frontend — DEF-01 corrigido)', async () => {
      await service.filtrar({ anoMin: 2020, anoMax: 2025 });

      expect(repo.qb.andWhere).toHaveBeenCalledWith('veiculo.ano >= :anoMin', { anoMin: 2020 });
      expect(repo.qb.andWhere).toHaveBeenCalledWith('veiculo.ano <= :anoMax', { anoMax: 2025 });
    });

    it('anoInicio/anoFim têm prioridade sobre anoMin/anoMax', async () => {
      await service.filtrar({ anoMin: 2000, anoInicio: 2018, anoMax: 2030, anoFim: 2022 });

      expect(repo.qb.andWhere).toHaveBeenCalledWith('veiculo.ano >= :anoMin', { anoMin: 2018 });
      expect(repo.qb.andWhere).toHaveBeenCalledWith('veiculo.ano <= :anoMax', { anoMax: 2022 });
    });

    it('aceita preço mínimo igual a zero (valor falsy não pode ser ignorado)', async () => {
      await service.filtrar({ precoMin: 0 });

      expect(repo.qb.andWhere).toHaveBeenCalledWith('veiculo.preco >= :precoMin', { precoMin: 0 });
    });

    it.each([
      ['preço', { precoMin: 200000, precoMax: 100000 }, 'O preço mínimo não pode ser maior que o preço máximo'],
      ['ano', { anoMin: 2025, anoMax: 2020 }, 'O ano inicial não pode ser maior que o ano final'],
      ['ano (anoInicio/anoFim)', { anoInicio: 2025, anoFim: 2020 }, 'O ano inicial não pode ser maior que o ano final'],
    ])('rejeita faixa de %s invertida com 400 antes de consultar o banco', async (_c, filtro, mensagem) => {
      await expect(service.filtrar(filtro)).rejects.toThrow(new BadRequestException(mensagem));
      expect(repo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('aceita faixas com mínimo igual ao máximo', async () => {
      await expect(service.filtrar({ precoMin: 100000, precoMax: 100000, anoMin: 2024, anoMax: 2024 })).resolves.toEqual([]);
    });
  });

  describe('buscarPorId', () => {
    it('retorna o veículo', async () => {
      repo.findOne.mockResolvedValue(umVeiculo());
      await expect(service.buscarPorId(7)).resolves.toMatchObject({ id_veiculo: 7 });
      expect(repo.findOne).toHaveBeenCalledWith({ where: { id_veiculo: 7 } });
    });

    it('lança 404 quando não existe', async () => {
      await expect(service.buscarPorId(404)).rejects.toThrow(new NotFoundException('Veículo não encontrado'));
    });
  });

  describe('atualizar', () => {
    it('lança 404 quando o veículo não existe', async () => {
      await expect(service.atualizar(9, { cor: 'Azul' })).rejects.toThrow('Veículo com ID 9 não encontrado');
    });

    it('não permite editar veículo vendido', async () => {
      repo.findOneBy.mockResolvedValue(umVeiculo({ status: StatusVeiculo.VENDIDO }));

      await expect(service.atualizar(7, { cor: 'Azul' })).rejects.toThrow('Veículos vendidos não podem ser editados');
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('sem identificadores no corpo, não consulta duplicidade e preserva o preço', async () => {
      repo.findOneBy.mockResolvedValue(umVeiculo());

      const atualizado = await service.atualizar(7, { cor: 'Azul' });

      expect(repo.findOne).not.toHaveBeenCalled();
      expect(atualizado).toMatchObject({ cor: 'Azul', preco: '100000.00' });
    });

    it('verifica duplicidade apenas dos identificadores enviados, excluindo o próprio veículo', async () => {
      repo.findOneBy.mockResolvedValue(umVeiculo());

      await service.atualizar(7, { placa: 'XYZ9A88', preco: 95000 });

      expect(repo.findOne).toHaveBeenCalledWith({ where: [{ placa: 'XYZ9A88', id_veiculo: Not(7) }] });
      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ placa: 'XYZ9A88', preco: '95000.00' }));
    });

    it('recusa placa/chassi/RENAVAM que pertença a outro veículo', async () => {
      repo.findOneBy.mockResolvedValue(umVeiculo());
      repo.findOne.mockResolvedValue(umVeiculo({ id_veiculo: 8 }));

      await expect(service.atualizar(7, { chassi: '9BWZZZ377VT004999' })).rejects.toBeInstanceOf(ConflictException);
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('atualizarStatus', () => {
    it('altera de disponível para em manutenção, dentro de transação', async () => {
      ds.manager.findOne.mockResolvedValue(umVeiculo());

      await expect(service.atualizarStatus(7, StatusVeiculo.EM_MANUTENCAO)).resolves.toMatchObject({
        status: StatusVeiculo.EM_MANUTENCAO,
      });
      expect(ds.transaction).toHaveBeenCalledTimes(1);
    });

    it('lança 404 para veículo inexistente', async () => {
      await expect(service.atualizarStatus(404, StatusVeiculo.EM_MANUTENCAO)).rejects.toBeInstanceOf(NotFoundException);
    });

    it.each([StatusVeiculo.VENDIDO, StatusVeiculo.RESERVADO])(
      'recusa marcar manualmente como "%s" com 400 (DEF-03 corrigido)',
      async (status) => {
        await expect(service.atualizarStatus(7, status)).rejects.toThrow(
          new BadRequestException('O status só pode ser alterado manualmente para em_manutencao'),
        );
        expect(ds.transaction).not.toHaveBeenCalled();
      },
    );

    it('recusa colocar em manutenção um veículo já vendido', async () => {
      ds.manager.findOne.mockResolvedValue(umVeiculo({ status: StatusVeiculo.VENDIDO }));
      await expect(service.atualizarStatus(7, StatusVeiculo.EM_MANUTENCAO)).rejects.toBeInstanceOf(ConflictException);
    });

    /**
     * DEF-11 — Veículo em manutenção não volta a ficar disponível.
     * A tela de estoque oferece "Em manutenção → Disponível" (e o UC12/README prevê
     * a alternância), mas o serviço só aceita EM_MANUTENCAO como destino: a API
     * responde 400 e o veículo fica preso em manutenção para sempre.
     */
    it.failing('[DEF-11] devolve à disponibilidade um veículo em manutenção', async () => {
      ds.manager.findOne.mockResolvedValue(umVeiculo({ status: StatusVeiculo.EM_MANUTENCAO }));

      await expect(service.atualizarStatus(7, StatusVeiculo.DISPONIVEL)).resolves.toMatchObject({
        status: StatusVeiculo.DISPONIVEL,
      });
    });

    /**
     * DEF-12 — Veículo reservado (venda pendente de aprovação) pode ir para manutenção.
     * Depois disso a aprovação/rejeição falha com 409 "O veículo não está mais
     * reservado" e a venda fica pendente indefinidamente. Só `disponivel` deveria
     * poder ir para manutenção.
     */
    it.failing('[DEF-12] recusa colocar em manutenção um veículo reservado', async () => {
      ds.manager.findOne.mockResolvedValue(umVeiculo({ status: StatusVeiculo.RESERVADO }));

      await expect(service.atualizarStatus(7, StatusVeiculo.EM_MANUTENCAO)).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
