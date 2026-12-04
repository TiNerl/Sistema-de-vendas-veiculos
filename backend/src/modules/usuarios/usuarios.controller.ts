import { Controller, Get, Post, Param, ParseIntPipe, Body, UseGuards, Patch, Req } from '@nestjs/common';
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
import { UsuariosService } from './usuarios.service';
import { CriarUsuarioDto } from './dto/criar-usuario.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { InativarUsuarioDto } from './dto/inativar-usuario.dto';
import { AtualizarUsuarioDto } from './dto/atualizar-usuario.dto';
import { Perfil } from './usuario.entity';

type RequisicaoAutenticada = {
    user: { id: number; perfil: Perfil };
}

@Controller('usuarios')
@ApiTags('Usuários')
@ApiBearerAuth('bearerAuth')
export class UsuariosController {
    constructor(private readonly usuariosService: UsuariosService) { }

   @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Get()
    @ApiOperation({ summary: 'Listar usuários', description: 'Apenas administradores autenticados podem consultar usuários.' })
    @ApiOkResponse({ description: 'Lista de usuários, sem os campos de senha.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    listar() {
        return this.usuariosService.listar();
    }
    
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Get(':id')
    @ApiOperation({ summary: 'Buscar usuário por ID', description: 'Apenas administradores autenticados podem consultar usuários.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário.' })
    @ApiOkResponse({ description: 'Usuário encontrado, sem o campo de senha.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiNotFoundResponse({ description: 'Usuário não encontrado.' })
    buscarPorId(@Param('id', ParseIntPipe) id: number) {
        return this.usuariosService.buscarPorId(id);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Post()
    @ApiOperation({ summary: 'Cadastrar usuário', description: 'Cria usuário ativo. Permitido somente a administradores autenticados; a senha não é devolvida.' })
    @ApiBody({ type: CriarUsuarioDto })
    @ApiCreatedResponse({ description: 'Usuário cadastrado, sem o campo de senha.' })
    @ApiBadRequestResponse({ description: 'Dados de entrada inválidos.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiConflictResponse({ description: 'Já existe usuário cadastrado com o CPF informado.' })
    cadastrar(@Body() dto: CriarUsuarioDto, @Req()request: RequisicaoAutenticada) {
        return this.usuariosService.cadastrar(dto, request.user.id);
    }


    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar usuário', description: 'Atualiza nome e/ou senha de usuário ativo. Permitido somente a administradores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário.' })
    @ApiBody({ type: AtualizarUsuarioDto })
    @ApiOkResponse({ description: 'Usuário atualizado, sem o campo de senha.' })
    @ApiBadRequestResponse({ description: 'Dados inválidos ou nenhum campo informado para atualização.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiNotFoundResponse({ description: 'Usuário não encontrado.' })
    @ApiConflictResponse({ description: 'Não é possível editar usuário inativo.' })
    atualizar(
        @Param('id', ParseIntPipe) id: number,
        @Body() dto: AtualizarUsuarioDto,
    ) {
        return this.usuariosService.atualizar(id, dto);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id/inativar')
    @ApiOperation({ summary: 'Inativar usuário', description: 'Inativa usuário identificado pelo ID e pelo CPF enviado no corpo. Permitido somente a administradores autenticados.' })
    @ApiParam({ name: 'id', type: Number, description: 'ID numérico do usuário.' })
    @ApiBody({ type: InativarUsuarioDto })
    @ApiOkResponse({ description: 'Usuário inativado, sem o campo de senha.' })
    @ApiBadRequestResponse({ description: 'CPF inválido ou dados de entrada inválidos.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    @ApiNotFoundResponse({ description: 'Usuário não encontrado para o ID e CPF informados.' })
    @ApiConflictResponse({ description: 'Usuário já inativo ou estado alterado durante a operação.' })
    inativar(@Param('id', ParseIntPipe) id: number, @Body() dto: InativarUsuarioDto, @Req() request: RequisicaoAutenticada) {
        return this.usuariosService.inativar(dto, id, request.user.id);
    }
}