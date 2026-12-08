import { IsOptional, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FiltrarRelatorioFaturamentoDto {
    @ApiPropertyOptional({ description: 'Data inicial para filtrar o faturamento.', example: '2025-01-01' })
    @IsOptional()
    @IsDateString()
    dataInicio?: string;
    @ApiPropertyOptional({ description: 'Data final para filtrar o faturamento.', example: '2025-12-31' })
    @IsOptional()
    @IsDateString()
    dataFim?: string;
}
