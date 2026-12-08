import {
    Inject,
    Injectable,
    NotFoundException,
    ConflictException,
    BadRequestException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, Not } from 'typeorm';
import { Cliente } from './cliente.entity';
import { CriarClienteDto } from './dto/criar-cliente.dto';
import { AtualizarClienteDto } from './dto/atualizar-cliente.dto';

@Injectable()
export class ClientesService {
    constructor(
        @InjectRepository(Cliente) private readonly repository: Repository<Cliente>,
        @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    ) { }

    async cadastrar(dto: CriarClienteDto) {
        const clienteExistente = await this.repository.findOne({
            where: [
                { cpf: dto.cpf },
                { email: dto.email }
            ]
        });

        if (clienteExistente) {
            if (clienteExistente.cpf === dto.cpf) {
                throw new ConflictException('Já existe um cliente cadastrado com este CPF');
            }
            if (clienteExistente.email === dto.email) {
                throw new ConflictException('Já existe um cliente cadastrado com este e-mail');
            }
        }

        const novoCliente = this.repository.create({
            nome: dto.nome,
            cpf: dto.cpf,
            email: dto.email,
            telefone: dto.telefone,
            cep: dto.cep,
            endereco: dto.endereco,
            cidade: dto.cidade,
            estado: dto.estado,
            documento: dto.documento,
            ativo: true
        });

        return await this.repository.save(novoCliente);
    }

    async inativar(id: number) {
        const cliente = await this.repository.findOneBy({ id_cliente: id });

        if (!cliente) {
            throw new NotFoundException(`Cliente com ID ${id} não encontrado`);
        }

        if (!cliente.ativo) {
            throw new ConflictException(`O cliente já está inativo`);
        }

        cliente.ativo = false;
        return await this.repository.save(cliente);
    }

    async findAll(busca?: string): Promise<Cliente[]> {
        const chaveCache = busca?.trim()
            ? `clientes:findAll:${busca}`
            : 'clientes:findAll:todos';
        const clientesEmCache = await this.cacheManager.get<Cliente[]>(chaveCache);

        if (clientesEmCache !== undefined) {
            console.log('[ClientesService] CACHE HIT');
            return clientesEmCache;
        }

        console.log('[ClientesService] CACHE MISS');

        let clientes: Cliente[];
        if (!busca || busca.trim() === '') {
            clientes = await this.repository.find({ order: { nome: 'ASC' } });
        } else {
            const termo = `%${busca}%`;

            clientes = await this.repository.find({
                where: [
                    { nome: ILike(termo) },
                    { cpf: ILike(termo) },
                    { email: ILike(termo) },
                ],
                order: { nome: 'ASC' },
            });
        }

        await this.cacheManager.set(chaveCache, clientes, 30_000);
        return clientes;
    }

    async buscarPorId(id: number): Promise<Cliente> {
        const cliente = await this.repository.findOneBy({ id_cliente: id });

        if (!cliente) {
            throw new NotFoundException(`Cliente com ID ${id} não encontrado`);
        }

        return cliente;
    }

    async atualizar(id: number, dto: AtualizarClienteDto) {
        if (Object.keys(dto).length === 0) {
            throw new BadRequestException(
                'Informe pelo menos um campo para atualizar',
            );
        }

        const cliente = await this.repository.findOneBy({ id_cliente: id });

        if (!cliente) {
            throw new NotFoundException(`Cliente com ID ${id} não encontrado`);
        }

        if (!cliente.ativo) {
            throw new ConflictException(
                'Clientes inativos não podem ser editados',
            );
        }

        const condicoes = [];

        if (dto.cpf !== undefined) {
            condicoes.push({
                cpf: dto.cpf,
                id_cliente: Not(id),
            });
        }

        if (dto.email !== undefined) {
            condicoes.push({
                email: dto.email,
                id_cliente: Not(id),
            });
        }

        if (condicoes.length > 0) {
            const clienteExistente = await this.repository.findOne({
                where: condicoes,
            });

            if (clienteExistente) {
                throw new ConflictException(
                    'Já existe outro cliente cadastrado com este CPF ou e-mail',
                );
            }
        }

        Object.assign(cliente, dto);
        return await this.repository.save(cliente);
    }
}