import {
    BadRequestException,
    ConflictException,
    Inject,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, Not, Repository } from 'typeorm';
import { CriarVeiculoDto } from './dto/criar-veiculo.dto';
import { Veiculo } from './veiculo.entity';
import { StatusVeiculo } from './veiculo-status.enum';
import { AtualizarVeiculoDto } from './dto/atualizar-veiculo.dto';
import { FiltrarVeiculosDto } from './dto/filtrar-veiculos.dto';
import { Auditoria } from '../auditoria/auditoria.entity';



@Injectable()
export class VeiculosService {
    constructor(
        @InjectRepository(Veiculo)
        private readonly repository: Repository<Veiculo>,
        private readonly dataSource: DataSource,
        @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    ) { }

    async cadastrar(dto: CriarVeiculoDto, atorId: number) {
        return this.dataSource.transaction(async (manager) => {
            const existente = await manager.findOne(Veiculo, {
                where: [
                    { placa: dto.placa },
                    { chassi: dto.chassi },
                    { renavam: dto.renavam },
                ],
            });

            if (existente) {
                throw new ConflictException('Placa, chassi ou RENAVAM já cadastrado');
            }

            const veiculo = manager.create(Veiculo, {
                ...dto,
                preco: dto.preco.toFixed(2),
                status: StatusVeiculo.DISPONIVEL,
            });

            const veiculoSalvo = await manager.save(Veiculo, veiculo);

            await manager.insert(Auditoria, {
                ator: { id_usuario: atorId },
                acao: 'VEICULO_CADASTRADO',
                recursoTipo: 'veiculo',
                recursoId: veiculoSalvo.id_veiculo,
                detalhes: {
                    marca: veiculoSalvo.marca,
                    modelo: veiculoSalvo.modelo,
                    ano: veiculoSalvo.ano,
                    placa: veiculoSalvo.placa,
                },
            });

            return veiculoSalvo;
        });
    }

    async filtrar(dto: FiltrarVeiculosDto) {
        const {
            marca,
            modelo,
            precoMin,
            precoMax,
            ano,
            anoMin,
            anoMax,
            combustivel,
            status,
        } = dto;

        if (
            precoMin !== undefined &&
            precoMax !== undefined &&
            precoMin > precoMax
        ) {
            throw new BadRequestException(
                'O preço mínimo não pode ser maior que o preço máximo',
            );
        }

        if (
            anoMin !== undefined &&
            anoMax !== undefined &&
            anoMin > anoMax
        ) {
            throw new BadRequestException(
                'O ano inicial não pode ser maior que o ano final',
            );
        }

        const filtrosOrdenados = Object.entries(dto)
            .filter(([, valor]) => valor !== undefined)
            .sort(([chaveA], [chaveB]) =>
                chaveA < chaveB ? -1 : chaveA > chaveB ? 1 : 0,
            );
        const chaveCache = `veiculos:filtrar:${JSON.stringify(filtrosOrdenados)}`;
        const veiculosEmCache = await this.cacheManager.get<Veiculo[]>(chaveCache);

        if (veiculosEmCache !== undefined) {
            console.log('[VeiculosService] CACHE HIT');
            return veiculosEmCache;
        }

        console.log('[VeiculosService] CACHE MISS');

        const query = this.repository.createQueryBuilder('veiculo');

        const marcaNormalizada = marca?.trim();
        const modeloNormalizado = modelo?.trim();

        if (marcaNormalizada) {
            query.andWhere({ marca: ILike(`%${marcaNormalizada}%`) });
        }

        if (modeloNormalizado) {
            query.andWhere({ modelo: ILike(`%${modeloNormalizado}%`) });
        }

        if (precoMin !== undefined) {
            query.andWhere('veiculo.preco >= :precoMin', {
                precoMin,
            });
        }

        if (precoMax !== undefined) {
            query.andWhere('veiculo.preco <= :precoMax', {
                precoMax,
            });
        }

        if (ano !== undefined) {
            query.andWhere('veiculo.ano = :ano', { ano });
        }

        if (anoMin !== undefined) {
            query.andWhere('veiculo.ano >= :anoMin', {
                anoMin: anoMin,
            });
        }

        if (anoMax !== undefined) {
            query.andWhere('veiculo.ano <= :anoMax', {
                anoMax: anoMax,
            });
        }

        if (combustivel) {
            query.andWhere('veiculo.combustivel = :combustivel', {
                combustivel,
            });
        }

        if (status) {
            query.andWhere('veiculo.status = :status', { status });
        }


        const veiculos = await query
            .orderBy('veiculo.id_veiculo', 'DESC')
            .getMany();

        await this.cacheManager.set(chaveCache, veiculos, 30_000);
        return veiculos;
    }


    async buscarPorId(id: number) {
        const veiculo = await this.repository.findOne({ where: { id_veiculo: id } });

        if (!veiculo) {
            throw new NotFoundException('Veículo não encontrado');
        }

        return veiculo;
    }

    async atualizar(id: number, dto: AtualizarVeiculoDto) {
        const veiculo = await this.repository.findOneBy({
            id_veiculo: id,
        });

        if (!veiculo) {
            throw new NotFoundException(
                `Veículo com ID ${id} não encontrado`,
            );
        }
        if (veiculo.status === StatusVeiculo.VENDIDO) {
            throw new ConflictException(
                'Veículos vendidos não podem ser editados',
            );
        }

        const condicoes = [
            ...(dto.placa !== undefined ? [{ placa: dto.placa }] : []),
            ...(dto.chassi !== undefined ? [{ chassi: dto.chassi }] : []),
            ...(dto.renavam !== undefined ? [{ renavam: dto.renavam }] : []),
        ].map(condicao => ({ ...condicao, id_veiculo: Not(id) }));

        if (condicoes.length > 0) {
            const existente = await this.repository.findOne({
                where: condicoes,
            });

            if (existente) {
                throw new ConflictException('Placa, chassi ou RENAVAM já cadastrado');
            }
        }

        Object.assign(veiculo, {
            ...dto,
            ...(dto.preco !== undefined && {
                preco: dto.preco.toFixed(2),
            }),
        });

        return this.repository.save(veiculo);
    }

    async atualizarStatus(id: number, status: StatusVeiculo) {
        return this.dataSource.transaction(async (manager) => {
            const veiculo = await manager.findOne(Veiculo, {
                where: { id_veiculo: id },
            });

            if (!veiculo) {
                throw new NotFoundException('Veículo não encontrado');
            }

            const transicaoPermitida =
                (veiculo.status === StatusVeiculo.DISPONIVEL &&
                    status === StatusVeiculo.EM_MANUTENCAO) ||
                (veiculo.status === StatusVeiculo.EM_MANUTENCAO &&
                    status === StatusVeiculo.DISPONIVEL);

            if (!transicaoPermitida) {
                throw new BadRequestException(
                    'Só é permitido alterar entre disponivel e em_manutencao',
                );
            }
            veiculo.status = status;

            const veiculoAtualizado = await manager.save(Veiculo, veiculo);
            await this.cacheManager.clear();

            return veiculoAtualizado;
        });
    }
}