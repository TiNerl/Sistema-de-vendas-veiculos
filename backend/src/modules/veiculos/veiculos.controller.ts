import { Query, Body, Controller, Get, Param, ParseIntPipe, Post, Patch, UseGuards, Req } from '@nestjs/common';
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiBody,
    ApiConflictResponse,
    ApiCreatedResponse,
    ApiForbiddenResponse,
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiParam,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AtualizarStatusVeiculoDto } from './dto/atualizar-status-veiculo.dto';
import { CriarVeiculoDto } from './dto/criar-veiculo.dto';
import { VeiculosService } from './veiculos.service';
import { AtualizarVeiculoDto } from './dto/atualizar-veiculo.dto';
import { FiltrarVeiculosDto } from './dto/filtrar-veiculos.dto';
import type { Perfil } from '../usuarios/usuario.entity';

type RequisicaoAutenticada = {
    user: { id: number; perfil: Perfil };
};

@Controller('veiculos')
@ApiTags('Veículos')
@ApiBearerAuth('bearerAuth')
export class VeiculosController {
    constructor(private readonly veiculosService: VeiculosService) { }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get()
    @ApiOperation({ summary: 'Filtrar veículos', description: 'Lista veículos usando os filtros opcionais. As respostas ficam em cache por até 30 segundos. Permitido a administradores e vendedores autenticados.' })
    @ApiOkResponse({ description: 'Lista de veículos que correspondem aos filtros.' })
    @ApiBadRequestResponse({ description: 'Faixa de preço ou de ano inconsistente, ou filtro inválido.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    filtrar(@Query() dto: FiltrarVeiculosDto) {
        return this.veiculosService.filtrar(dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get(':id')
    @ApiOperation({ summary: 'Buscar veículo por ID', description: 'Permitido a administradores e vendedores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do veículo.' })
    @ApiOkResponse({ description: 'Veículo encontrado.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Veículo não encontrado.' })
    buscarPorId(@Param('id', ParseIntPipe) id: number) {
        return this.veiculosService.buscarPorId(id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Post()
    @ApiOperation({ summary: 'Cadastrar veículo', description: 'Cadastra veículo com status inicial disponível. Permitido a administradores e vendedores autenticados.' })
    @ApiBody({ type: CriarVeiculoDto })
    @ApiCreatedResponse({ description: 'Veículo cadastrado.' })
    @ApiBadRequestResponse({ description: 'Dados de entrada inválidos.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiConflictResponse({ description: 'Placa, chassi ou RENAVAM já cadastrado.' })
    cadastrar(@Body() dto: CriarVeiculoDto, @Req() request: RequisicaoAutenticada) {
        return this.veiculosService.cadastrar(dto, request.user.id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar veículo', description: 'Atualiza os campos enviados. Permitido a administradores e vendedores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do veículo.' })
    @ApiBody({ type: AtualizarVeiculoDto })
    @ApiOkResponse({ description: 'Veículo atualizado.' })
    @ApiBadRequestResponse({ description: 'Dados de entrada inválidos.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Veículo não encontrado.' })
    @ApiConflictResponse({ description: 'Veículo vendido ou placa, chassi ou RENAVAM já cadastrado.' })
    atualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarVeiculoDto) {
        return this.veiculosService.atualizar(id, dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id/status')
    @ApiOperation({ summary: 'Atualizar status do veículo', description: 'Somente administradores autenticados podem alterar o status manualmente; o único status aceito nesta operação é em_manutencao.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do veículo.' })
    @ApiBody({ type: AtualizarStatusVeiculoDto })
    @ApiOkResponse({ description: 'Status do veículo atualizado.' })
    @ApiBadRequestResponse({ description: 'Status inválido ou diferente de em_manutencao.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiNotFoundResponse({ description: 'Veículo não encontrado.' })
    @ApiConflictResponse({ description: 'Veículo vendido não pode ser editado.' })
    atualizarStatus(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: AtualizarStatusVeiculoDto,
    ) {
        return this.veiculosService.atualizarStatus(id, dto.status);
    }
}