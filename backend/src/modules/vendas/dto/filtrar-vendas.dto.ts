import { IsOptional, IsDateString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class FiltrarVendasDto {
  @ApiPropertyOptional({ description: 'Filtra pelo ID do cliente.', example: 10, minimum: 1 })
  @IsOptional()
  @Min(1)
  @Type(() => Number)
  @IsInt({ message: 'O ID do cliente deve ser um número inteiro' })
  cliente_id?: number;

  @ApiPropertyOptional({ description: 'Data inicial no formato YYYY-MM-DD.', example: '2025-01-01' })
  @IsOptional()
  @IsDateString({}, { message: 'A data inicial deve estar num formato de data válido (YYYY-MM-DD)' })
  dataInicio?: string;

  @ApiPropertyOptional({ description: 'Data final no formato YYYY-MM-DD.', example: '2025-12-31' })
  @IsOptional()
  @IsDateString({}, { message: 'A data final deve estar num formato de data válido (YYYY-MM-DD)' })
  dataFim?: string;
}