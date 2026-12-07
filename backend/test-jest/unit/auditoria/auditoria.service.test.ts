/**
 * UC21 – Consultar log de auditoria (RF-USU-16, RNF007).
 */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Auditoria } from '../../../src/modules/auditoria/auditoria.entity';
import { AuditoriaService } from '../../../src/modules/auditoria/auditoria.service';
import { criarRepositorioMock, type RepositorioMock } from '../../helpers/mocks';

describe('AuditoriaService.buscarTodas', () => {
  let repo: RepositorioMock;
  let service: AuditoriaService;

  beforeEach(async () => {
    repo = criarRepositorioMock();
    const modulo = await Test.createTestingModule({
      providers: [AuditoriaService, { provide: getRepositoryToken(Auditoria), useValue: repo }],
    }).compile();
    service = modulo.get(AuditoriaService);
  });

  it('lista do mais recente para o mais antigo', async () => {
    repo.qb.getMany.mockResolvedValue([{ id: 2 }, { id: 1 }]);

    await expect(service.buscarTodas()).resolves.toEqual([{ id: 2 }, { id: 1 }]);
    expect(repo.createQueryBuilder).toHaveBeenCalledWith('auditoria');
    expect(repo.qb.orderBy).toHaveBeenCalledWith('auditoria.criadaEm', 'DESC');
  });

  it('expõe do autor apenas id e nome (nunca CPF ou hash de senha)', async () => {
    await service.buscarTodas();

    expect(repo.qb.leftJoin).toHaveBeenCalledWith('auditoria.ator', 'ator');
    expect(repo.qb.leftJoinAndSelect).not.toHaveBeenCalled();
    expect(repo.qb.addSelect).toHaveBeenCalledWith(['ator.id_usuario', 'ator.nome']);
  });
});
