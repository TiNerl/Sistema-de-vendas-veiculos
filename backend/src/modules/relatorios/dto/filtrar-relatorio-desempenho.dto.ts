import { IsOptional, IsDateString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FiltrarRelatorioDesempenhoDto {
    @ApiPropertyOptional({ description: 'ID do vendedor para filtrar (o filtro não amplia os dados visíveis ao usuário vendedor).', example: 4, minimum: 1 })
    @IsOptional()
    @Min(1)
    id_usuario?: number;

    @ApiPropertyOptional({ description: 'Data inicial para filtrar o desempenho.', example: '2025-01-01' })
    @IsOptional()
    @IsDateString()
    dataInicio?: string;

    @ApiPropertyOptional({ description: 'Data final para filtrar o desempenho.', example: '2025-12-31' })
    @IsOptional()
    @IsDateString()
    dataFim?: string;
}