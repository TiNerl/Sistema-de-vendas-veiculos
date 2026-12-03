import { Controller, Get, UseGuards } from '@nestjs/common';
import {
    ApiBearerAuth,
    ApiForbiddenResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuditoriaService } from './auditoria.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('auditoria')
@ApiTags('Auditoria')
@ApiBearerAuth('bearerAuth')
export class AuditoriaController {
    constructor(private readonly auditoriasService: AuditoriaService,) { }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Get()
    @ApiOperation({ summary: 'Listar registros de auditoria', description: 'Retorna os registros em ordem decrescente de criação. Permitido somente a administradores autenticados.' })
    @ApiOkResponse({ description: 'Lista de registros de auditoria, incluindo o identificador e o nome do autor quando disponíveis.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil diferente de administrador.' })
    buscarTodas() {
        return this.auditoriasService.buscarTodas();
    }
}