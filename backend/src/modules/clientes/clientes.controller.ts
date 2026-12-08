import { Controller, Get, Post, Patch, Param, ParseIntPipe, UseGuards, Body, Query, Req } from '@nestjs/common';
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
    ApiQuery,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ClientesService } from './clientes.service';
import { CriarClienteDto } from './dto/criar-cliente.dto';
import { AtualizarClienteDto } from './dto/atualizar-cliente.dto';
import type { Perfil } from '../usuarios/usuario.entity';

type RequisicaoAutenticada = {
    user: { id: number; perfil: Perfil };
};

@Controller('clientes')
@ApiTags('Clientes')
@ApiBearerAuth('bearerAuth')
export class ClientesController {
    constructor(private readonly clientesService: ClientesService) { }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Post()
    @ApiOperation({ summary: 'Cadastrar cliente', description: 'Cadastra cliente. Permitido a administradores e vendedores autenticados.' })
    @ApiBody({ type: CriarClienteDto })
    @ApiCreatedResponse({ description: 'Cliente cadastrado.' })
    @ApiBadRequestResponse({ description: 'Dados de entrada inválidos.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiConflictResponse({ description: 'Já existe cliente com o CPF ou e-mail informado.' })
    cadastrar(@Body() dto: CriarClienteDto, @Req() request: RequisicaoAutenticada) {
        return this.clientesService.cadastrar(dto, request.user.id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Patch(':id/inativar')
    @ApiOperation({ summary: 'Inativar cliente', description: 'Inativa cliente. Permitido a administradores e vendedores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do cliente.' })
    @ApiOkResponse({ description: 'Cliente inativado.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Cliente não encontrado.' })
    @ApiConflictResponse({ description: 'Cliente já está inativo.' })
inativar(@Param('id', ParseIntPipe) id: number, @Req() request: RequisicaoAutenticada,) {
    return this.clientesService.inativar(id, request.user.id);
}

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get()
    @ApiOperation({ summary: 'Listar e pesquisar clientes', description: 'Lista clientes em ordem alfabética; a busca opcional considera nome, CPF e e-mail. As respostas ficam em cache por até 30 segundos. Permitido a administradores e vendedores autenticados.' })
    @ApiQuery({ name: 'busca', required: false, type: String, description: 'Texto de busca em nome, CPF ou e-mail.' })
    @ApiOkResponse({ description: 'Lista de clientes.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    findAll(@Query('busca') busca?: string) {
        return this.clientesService.findAll(busca);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get(':id')
    @ApiOperation({ summary: 'Buscar cliente por ID', description: 'Permitido a administradores e vendedores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do cliente.' })
    @ApiOkResponse({ description: 'Cliente encontrado.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Cliente não encontrado.' })
    buscarPorId(@Param('id', ParseIntPipe) id: number) {
        return this.clientesService.buscarPorId(id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar cliente', description: 'Atualiza os campos enviados do cliente. Permitido a administradores e vendedores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do cliente.' })
    @ApiBody({ type: AtualizarClienteDto })
    @ApiOkResponse({ description: 'Cliente atualizado.' })
    @ApiBadRequestResponse({ description: 'Dados inválidos ou nenhum campo informado para atualização.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    @ApiNotFoundResponse({ description: 'Cliente não encontrado.' })
    @ApiConflictResponse({ description: 'Cliente inativo ou CPF/e-mail já cadastrado.' })
    atualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: AtualizarClienteDto) {
        return this.clientesService.atualizar(id, dto);
    }
}