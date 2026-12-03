import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEnum,
    IsIn,
    IsInt,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';
import { StatusVeiculo } from '../veiculo-status.enum';

export class FiltrarVeiculosDto {
    @ApiPropertyOptional({ description: 'Filtro parcial por marca.', example: 'Marca Exemplo', maxLength: 100 })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    marca?: string;

    @ApiPropertyOptional({ description: 'Filtro parcial por modelo.', example: 'Modelo Exemplo', maxLength: 100 })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    modelo?: string;

    @ApiPropertyOptional({ description: 'Preço mínimo.', example: 10000, minimum: 0 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    precoMin?: number;

    @ApiPropertyOptional({ description: 'Preço máximo.', example: 100000, minimum: 0 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    precoMax?: number;

    @ApiPropertyOptional({ description: 'Ano exato.', example: 2022, minimum: 1886, maximum: 2100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1886)
    @Max(2100)
    ano?: number;

    @ApiPropertyOptional({ description: 'Ano mínimo.', example: 2018, minimum: 1886, maximum: 2100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1886)
    @Max(2100)
    anoMin?: number;

    @ApiPropertyOptional({ description: 'Ano máximo.', example: 2024, minimum: 1886, maximum: 2100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1886)
    @Max(2100)
    anoMax?: number;
    @ApiPropertyOptional({ description: 'Ano inicial da faixa.', example: 2018, minimum: 1886, maximum: 2100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1886)
    @Max(2100)
    anoInicio?: number;

    @ApiPropertyOptional({ description: 'Ano final da faixa.', example: 2024, minimum: 1886, maximum: 2100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1886)
    @Max(2100)
    anoFim?: number;

    @ApiPropertyOptional({ description: 'Combustível.', enum: ['gasolina', 'etanol', 'flex', 'diesel', 'eletrico', 'hibrido'], example: 'flex' })
    @IsOptional()
    @IsString()
    @IsIn(['gasolina', 'etanol', 'flex', 'diesel', 'eletrico', 'hibrido'])
    combustivel?: string;

    @ApiPropertyOptional({ description: 'Status do veículo.', enum: StatusVeiculo, example: StatusVeiculo.DISPONIVEL })
    @IsOptional()
    @IsEnum(StatusVeiculo)
    status?: StatusVeiculo;

}