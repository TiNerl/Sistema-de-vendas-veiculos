import { Controller, Post, Get, Req, Body, Query, UseGuards, Patch, Param, ParseIntPipe } from '@nestjs/common';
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
import { VendasService } from './vendas.service';
import { CadastrarVendaDto } from './dto/cadastrar-venda.dto';
import { FiltrarVendasDto } from './dto/filtrar-vendas.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { Perfil } from '../usuarios/usuario.entity';

type RequisicaoAutenticada = {
    user: { id: number; perfil: Perfil };
}

@Controller('vendas')
@ApiTags('Vendas')
@ApiBearerAuth('bearerAuth')
export class VendasController {
    constructor(private readonly vendasService: VendasService) { }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Post()
    @ApiOperation({
        summary: 'Cadastrar venda',
        description: 'Administradores e vendedores autenticados podem registrar vendas. Para administrador, id_usuario_responsavel é obrigatório e deve identificar vendedor ativo; vendedor é associado automaticamente ao registro. Descontos acima de 10% registrados por vendedor deixam a venda pendente de aprovação.',
    })
    @ApiBody({ type: CadastrarVendaDto })
    @ApiCreatedResponse({ description: 'Venda registrada com os dados relacionados de cliente, veículo e usuários.' })
    @ApiBadRequestResponse({ description: 'Dados inválidos ou responsável não informado/inválido para administrador.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Usuário, cliente ou veículo não encontrado.' })
    @ApiConflictResponse({ description: 'Cliente inativo ou veículo indisponível.' })
    cadastrar(@Body() dto: CadastrarVendaDto, @Req() request: RequisicaoAutenticada) {
        return this.vendasService.cadastrarVenda(dto, request.user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get()
    @ApiOperation({ summary: 'Listar vendas', description: 'Permite filtros por cliente e intervalo de datas. Vendedores consultam somente as vendas associadas a si; administradores podem consultar todas.' })
    @ApiOkResponse({ description: 'Lista de vendas e dados relacionados.' })
    @ApiBadRequestResponse({ description: 'Intervalo de datas inválido.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    findAll(@Query() dto: FiltrarVendasDto, @Req() request: RequisicaoAutenticada) {
        return this.vendasService.buscarTodas(dto, request.user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get(':id')
    @ApiOperation({ summary: 'Buscar venda por ID', description: 'Vendedores acessam somente vendas associadas a si; administradores podem consultar qualquer venda.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico da venda.' })
    @ApiOkResponse({ description: 'Venda encontrada com dados relacionados.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Venda não encontrada ou não acessível pelo vendedor autenticado.' })
    buscarPorId(
        @Param('id', ParseIntPipe) id: number,
        @Req() request: RequisicaoAutenticada,
    ) {
        return this.vendasService.buscarPorId(id, request.user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id/aprovar')
    @ApiOperation({ summary: 'Aprovar venda pendente', description: 'Apenas administradores autenticados podem aprovar uma venda pendente.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico da venda.' })
    @ApiOkResponse({ description: 'Venda aprovada.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiNotFoundResponse({ description: 'Venda pendente não encontrada.' })
    @ApiConflictResponse({ description: 'Venda não está mais pendente ou veículo reservado não está disponível.' })
    aprovar(@Param('id', ParseIntPipe) id:number, @Req() request: RequisicaoAutenticada) {
        return this.vendasService.aprovar(id, request.user.id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id/rejeitar')
    @ApiOperation({ summary: 'Rejeitar venda pendente', description: 'Apenas administradores autenticados podem rejeitar uma venda pendente.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico da venda.' })
    @ApiOkResponse({ description: 'Venda rejeitada.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiNotFoundResponse({ description: 'Venda pendente não encontrada.' })
    @ApiConflictResponse({ description: 'Venda não está mais pendente ou veículo reservado não está disponível.' })
    rejeitar(@Param('id', ParseIntPipe) id:number, @Req() request: RequisicaoAutenticada) {
        return this.vendasService.rejeitar(id, request.user.id);
    }
}