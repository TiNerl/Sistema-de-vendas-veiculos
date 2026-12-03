import { Controller, Get, Header, Query, UseGuards, Req } from '@nestjs/common';
import {
    ApiBadRequestResponse,
    ApiBearerAuth,
    ApiForbiddenResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RelatoriosService } from './relatorios.service';
import { FiltrarRelatorioFaturamentoDto } from './dto/filtrar-relatorio-faturamento.dto';
import { FiltrarRelatorioDesempenhoDto } from './dto/filtrar-relatorio-desempenho.dto';

type RequisicaoAutenticada = {
    user: {
        id: number;
        perfil: string;
    }
};

@Controller('relatorios')
@ApiTags('Relatórios')
@ApiBearerAuth('bearerAuth')
export class RelatoriosController {
    constructor(private readonly relatoriosService: RelatoriosService) { }

    @UseGuards(JwtAuthGuard, RolesGuard)
        @Roles('admin', 'vendedor')
        @Get('faturamento')
        @ApiOperation({ summary: 'Gerar relatório de faturamento', description: 'Retorna faturamento agrupado por ano e mês. Permitido a administradores e vendedores autenticados.' })
        @ApiOkResponse({ description: 'Lista agregada por ano e mês com quantidade de vendas e faturamento total.' })
        @ApiBadRequestResponse({ description: 'Data inválida ou data inicial posterior à final.' })
        @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
        @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
        gerarRelatorioFaturamento(@Query() filtro: FiltrarRelatorioFaturamentoDto) {
            return this.relatoriosService.gerarRelatorioFaturamento(filtro);
        }

        @UseGuards(JwtAuthGuard, RolesGuard)
        @Roles('admin', 'vendedor')
        @Get('faturamento/csv')
        @Header('Content-Type', 'text/csv; charset=utf-8')
        @Header('Content-Disposition', 'attachment; filename="faturamento.csv"')
        @ApiOperation({ summary: 'Exportar relatório de faturamento em CSV', description: 'Exporta o relatório de faturamento com os cabeçalhos Ano, Mês, Quantidade de vendas e Faturamento total.' })
        @ApiOkResponse({
            description: 'Arquivo CSV em UTF-8.',
            content: { 'text/csv': { schema: { type: 'string', example: 'Ano,Mês,Quantidade de vendas,Faturamento total' } } },
            headers: {
                'Content-Disposition': {
                    description: 'Nome do arquivo exportado.',
                    schema: { type: 'string', example: 'attachment; filename="faturamento.csv"' },
                },
            },
        })
        @ApiBadRequestResponse({ description: 'Data inválida ou data inicial posterior à final.' })
        @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
        @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
        exportarRelatorioFaturamentoCsv(
            @Query() filtro: FiltrarRelatorioFaturamentoDto,
        ) {
            return this.relatoriosService.exportarRelatorioFaturamentoCsv(filtro);
        }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get('estoque')
    @ApiOperation({ summary: 'Gerar relatório de estoque', description: 'Retorna quantidade e valor total de veículos agrupados por status. Permitido a administradores e vendedores autenticados.' })
    @ApiOkResponse({ description: 'Totais de quantidade e valor por status de veículo.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    gerarRelatorioEstoque() {
        return this.relatoriosService.gerarRelatorioEstoque();
    }

        @UseGuards(JwtAuthGuard, RolesGuard)
        @Roles('admin', 'vendedor')
        @Get('estoque/csv')
        @Header('Content-Type', 'text/csv; charset=utf-8')
        @Header('Content-Disposition', 'attachment; filename="estoque.csv"')
        @ApiOperation({ summary: 'Exportar relatório de estoque em CSV', description: 'Exporta o relatório de estoque com os cabeçalhos Status, Quantidade de veículos e Valor total.' })
        @ApiOkResponse({
            description: 'Arquivo CSV em UTF-8.',
            content: { 'text/csv': { schema: { type: 'string', example: 'Status,Quantidade de veículos,Valor total' } } },
            headers: {
                'Content-Disposition': {
                    description: 'Nome do arquivo exportado.',
                    schema: { type: 'string', example: 'attachment; filename="estoque.csv"' },
                },
            },
        })
        @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
        @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
        exportarRelatorioEstoqueCsv() {
            return this.relatoriosService.exportarRelatorioEstoqueCsv();
        }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get('desempenho-vendedores')
    @ApiOperation({ summary: 'Gerar relatório de desempenho de vendedores', description: 'Retorna vendas concluídas, faturamento e comissão por vendedor. Administradores podem filtrar por id_usuario; vendedor autenticado recebe somente seus próprios dados.' })
    @ApiOkResponse({ description: 'Lista agregada por vendedor com quantidade de vendas, faturamento total e comissão total.' })
    @ApiBadRequestResponse({ description: 'Data inválida ou data inicial posterior à final.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    gerarRelatorioDesempenhoVendedores(@Query() filtro: FiltrarRelatorioDesempenhoDto, @Req() request: RequisicaoAutenticada) {
        return this.relatoriosService.gerarRelatorioDesempenhoVendedores(filtro, request.user);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin', 'vendedor')
    @Get('desempenho-vendedores/csv')
    @Header('Content-Type', 'text/csv; charset=utf-8')
    @Header('Content-Disposition', 'attachment; filename="desempenho-vendedores.csv"')
    @ApiOperation({ summary: 'Exportar relatório de desempenho em CSV', description: 'Exporta os mesmos dados e respeita a filtragem por perfil do relatório JSON.' })
    @ApiOkResponse({
        description: 'Arquivo CSV em UTF-8.',
        content: { 'text/csv': { schema: { type: 'string', example: 'ID do vendedor,Nome do vendedor,Quantidade de vendas,Faturamento total,Comissão total' } } },
        headers: {
            'Content-Disposition': {
                description: 'Nome do arquivo exportado.',
                schema: { type: 'string', example: 'attachment; filename="desempenho-vendedores.csv"' },
            },
        },
    })
    @ApiBadRequestResponse({ description: 'Data inválida ou data inicial posterior à final.' })
    @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
    @ApiForbiddenResponse({ description: 'Perfil sem permissão.' })
    exportarRelatorioDesempenhoVendedoresCsv(
        @Query() filtro: FiltrarRelatorioDesempenhoDto,
        @Req() request: RequisicaoAutenticada,
    ) {
        return this.relatoriosService.exportarRelatorioDesempenhoVendedoresCsv(filtro, request.user);
    }
}
