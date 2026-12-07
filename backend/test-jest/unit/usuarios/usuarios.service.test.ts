/**
 * UC02 – Cadastrar usuário (RF-USU-09) | UC03 – Inativar usuário (RF-USU-15)
 * UC04 – Listar/consultar usuários | UC04b – Editar usuário (nome/senha)
 * RNF004 – senha nunca é exposta | RNF007 – operações críticas geram auditoria.
 *
 * Observação: `jest.mock` usa o objeto global `jest` (e não o importado de
 * @jest/globals) para que o SWC eleve (hoist) a chamada acima dos imports.
 */
import { beforeEach, describe, expect, it } from '@jest/globals';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Auditoria } from '../../../src/modules/auditoria/auditoria.entity';
import { Usuario } from '../../../src/modules/usuarios/usuario.entity';
import { UsuariosService } from '../../../src/modules/usuarios/usuarios.service';
import {
  auditoriasGravadas,
  criarDataSourceMock,
  criarRepositorioMock,
  type DataSourceMock,
  type FnMock,
  type RepositorioMock,
} from '../../helpers/mocks';
import { umAdministrador, umUsuario } from '../../helpers/fabricas';

jest.mock('bcrypt', () => ({ hash: jest.fn(), compare: jest.fn() }));
const bcryptMock = bcrypt as unknown as { hash: FnMock };

const ATOR = 1; // administrador que executa a operação (vem do JWT)

describe('UsuariosService', () => {
  let repo: RepositorioMock;
  let ds: DataSourceMock;
  let service: UsuariosService;

  beforeEach(async () => {
    repo = criarRepositorioMock();
    ds = criarDataSourceMock();
    ds.manager.save.mockImplementation(async (_e: unknown, u: unknown) => ({ id_usuario: 3, ...(u as object) }));
    ds.manager.create.mockImplementation((_e: unknown, u: unknown) => ({ ...(u as object) }));
    bcryptMock.hash.mockResolvedValue('$2b$10$hashGerado');
    const modulo = await Test.createTestingModule({
      providers: [
        UsuariosService,
        { provide: getRepositoryToken(Usuario), useValue: repo },
        { provide: DataSource, useValue: ds },
      ],
    }).compile();
    service = modulo.get(UsuariosService);
  });

  describe('listar', () => {
    it('lista usuários ordenados por id e sem o campo senha', async () => {
      repo.find.mockResolvedValue([umAdministrador(), umUsuario()]);

      const lista = await service.listar();

      expect(repo.find).toHaveBeenCalledWith({ order: { id_usuario: 'ASC' } });
      expect(lista).toHaveLength(2);
      lista.forEach((u) => expect(u).not.toHaveProperty('senha'));
    });
  });

  describe('buscarPorId', () => {
    it('retorna o usuário sem senha', async () => {
      repo.findOneBy.mockResolvedValue(umUsuario());

      const usuario = await service.buscarPorId(2);

      expect(repo.findOneBy).toHaveBeenCalledWith({ id_usuario: 2 });
      expect(usuario).not.toHaveProperty('senha');
      expect(usuario.nome).toBe('Vendedora Teste');
    });

    it('lança 404 quando o usuário não existe', async () => {
      await expect(service.buscarPorId(999)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('buscarParaLogin', () => {
    it('seleciona explicitamente a senha (a coluna tem select: false)', async () => {
      await service.buscarParaLogin('52998224725');

      expect(repo.findOne).toHaveBeenCalledWith({
        where: { cpf: '52998224725' },
        select: expect.objectContaining({ senha: true, perfil: true, ativo: true }),
      });
    });
  });

  describe('cadastrar', () => {
    const dto = { nome: 'Novo Vendedor', cpf: '52998224725', senha: 'segredo1', perfil: 'vendedor' as const };

    it('grava o hash bcrypt (custo 10), cria ativo e não devolve a senha', async () => {
      const criado = await service.cadastrar(dto, ATOR);

      expect(bcryptMock.hash).toHaveBeenCalledWith('segredo1', 10);
      expect(ds.manager.create).toHaveBeenCalledWith(Usuario, {
        nome: 'Novo Vendedor',
        cpf: '52998224725',
        senha: '$2b$10$hashGerado',
        perfil: 'vendedor',
        ativo: true,
      });
      expect(criado).toEqual(expect.objectContaining({ id_usuario: 3, ativo: true }));
      expect(criado).not.toHaveProperty('senha');
    });

    it('registra USUARIO_CADASTRADO na auditoria, na mesma transação, com o administrador como ator', async () => {
      await service.cadastrar(dto, ATOR);

      expect(ds.transaction).toHaveBeenCalledTimes(1);
      expect(ds.manager.insert).toHaveBeenCalledWith(Auditoria, {
        ator: { id_usuario: ATOR },
        acao: 'USUARIO_CADASTRADO',
        recursoTipo: 'usuario',
        recursoId: 3,
        detalhes: { nome: 'Novo Vendedor', perfil: 'vendedor' },
      });
      expect(JSON.stringify(auditoriasGravadas(ds))).not.toContain('hashGerado');
    });

    it('recusa CPF já cadastrado com 409 e não grava nada (DEF-05 corrigido)', async () => {
      ds.manager.findOneBy.mockResolvedValue(umUsuario());

      await expect(service.cadastrar(dto, ATOR)).rejects.toThrow(
        new ConflictException('Já existe um usuário cadastrado com este CPF'),
      );
      expect(ds.manager.save).not.toHaveBeenCalled();
      expect(ds.manager.insert).not.toHaveBeenCalled();
    });
  });

  describe('atualizar (edição de nome/senha)', () => {
    it('exige ao menos um campo', async () => {
      await expect(service.atualizar(2, {})).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.findOneBy).not.toHaveBeenCalled();
    });

    it('lança 404 para usuário inexistente e 409 para usuário inativo', async () => {
      await expect(service.atualizar(9, { nome: 'X' })).rejects.toBeInstanceOf(NotFoundException);
      repo.findOneBy.mockResolvedValue(umUsuario({ ativo: false }));
      await expect(service.atualizar(2, { nome: 'X' })).rejects.toThrow('Não é possível editar um usuário inativo');
    });

    it('altera só o nome, sem gerar novo hash', async () => {
      repo.findOneBy.mockResolvedValue(umUsuario());

      const atualizado = await service.atualizar(2, { nome: 'Novo Nome' });

      expect(bcryptMock.hash).not.toHaveBeenCalled();
      expect(atualizado).toMatchObject({ nome: 'Novo Nome' });
      expect(atualizado).not.toHaveProperty('senha');
    });

    it('nova senha é gravada como hash bcrypt', async () => {
      repo.findOneBy.mockResolvedValue(umUsuario());

      await service.atualizar(2, { senha: 'novaSenha1' });

      expect(bcryptMock.hash).toHaveBeenCalledWith('novaSenha1', 10);
      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ senha: '$2b$10$hashGerado' }));
    });
  });

  describe('inativar', () => {
    it('exige que id e CPF correspondam ao mesmo usuário', async () => {
      await expect(service.inativar({ cpf: '00000000000' }, 2, ATOR)).rejects.toBeInstanceOf(NotFoundException);
      expect(ds.manager.findOneBy).toHaveBeenCalledWith(Usuario, { id_usuario: 2, cpf: '00000000000' });
    });

    it('lança 409 quando o usuário já está inativo', async () => {
      ds.manager.findOneBy.mockResolvedValue(umUsuario({ ativo: false }));

      await expect(service.inativar({ cpf: '52998224725' }, 2, ATOR)).rejects.toBeInstanceOf(ConflictException);
      expect(ds.manager.qb.execute).not.toHaveBeenCalled();
    });

    it('UPDATE condicional (ativo = true) protege contra inativação concorrente', async () => {
      ds.manager.findOneBy.mockResolvedValue(umUsuario());
      ds.manager.qb.execute.mockResolvedValue({ affected: 0 });

      await expect(service.inativar({ cpf: '52998224725' }, 2, ATOR)).rejects.toThrow('O usuário não está mais ativo');
      expect(ds.manager.qb.andWhere).toHaveBeenCalledWith('ativo = :ativo', { ativo: true });
      expect(ds.manager.insert).not.toHaveBeenCalled();
    });

    it('inativa logicamente, audita USUARIO_INATIVADO e devolve sem senha', async () => {
      ds.manager.findOneBy.mockResolvedValue(umUsuario());
      ds.manager.findOneByOrFail.mockResolvedValue(umUsuario({ ativo: false }));

      const resultado = await service.inativar({ cpf: '52998224725' }, 2, ATOR);

      expect(ds.manager.qb.set).toHaveBeenCalledWith({ ativo: false });
      expect(ds.manager.insert).toHaveBeenCalledWith(
        Auditoria,
        expect.objectContaining({ ator: { id_usuario: ATOR }, acao: 'USUARIO_INATIVADO', recursoId: 2 }),
      );
      expect(resultado.ativo).toBe(false);
      expect(resultado).not.toHaveProperty('senha');
    });
  });
});
