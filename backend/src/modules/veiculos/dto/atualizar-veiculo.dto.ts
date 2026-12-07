import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsIn,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

const ANO_ATUAL = new Date().getFullYear();

export class AtualizarVeiculoDto {
    @ApiPropertyOptional({ description: 'Nova marca do veículo.', example: 'Marca Exemplo', maxLength: 100 })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    marca?: string;

    @ApiPropertyOptional({ description: 'Novo modelo do veículo.', example: 'Modelo Exemplo', maxLength: 100 })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    modelo?: string;

    @ApiPropertyOptional({ description: 'Nova versão do veículo.', example: 'Versão 1.0', maxLength: 100 })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    versao?: string;

    @ApiPropertyOptional({ description: 'Novo ano, entre 1886 e o ano atual.', example: 2022, minimum: 1886 })
    @IsOptional()
    @IsInt()
    @Min(1886)
    @Max(ANO_ATUAL)
    ano?: number;

    @ApiPropertyOptional({ description: 'Nova cor do veículo.', example: 'Prata', maxLength: 50 })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    cor?: string;

    @ApiPropertyOptional({ description: 'Nova quilometragem.', example: 25000, minimum: 0, maximum: 2000000 })
    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(2000000)
    quilometragem?: number;

    @ApiPropertyOptional({ description: 'Novo tipo de combustível.', enum: ['gasolina', 'etanol', 'flex', 'diesel', 'eletrico', 'hibrido'], example: 'flex' })
    @IsOptional()
    @IsString()
    @IsIn(['gasolina', 'etanol', 'flex', 'diesel', 'eletrico', 'hibrido'])
    combustivel?: string;

    @ApiPropertyOptional({ description: 'Novo tipo de câmbio.', enum: ['manual', 'automatico', 'cvt', 'automatizado'], example: 'automatico' })
    @IsOptional()
    @IsString()
    @IsIn(['manual', 'automatico', 'cvt', 'automatizado'])
    cambio?: string;

    @ApiPropertyOptional({ description: 'Nova placa, no padrão antigo ou Mercosul.', example: 'ABC1D23' })
    @IsOptional()
    @Transform(({ value }) =>
        typeof value === 'string' ? value.replace(/-/g, '').trim().toUpperCase() : value,
    )
    @IsString()
    @Matches(/^(?:[A-Z]{3}\d{4}|[A-Z]{3}\d[A-Z0-9]\d{2})$/)
    placa?: string;

    @ApiPropertyOptional({ description: 'Novo chassi com 17 caracteres.', example: '9BWZZZ377VT004251', minLength: 17, maxLength: 17 })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
    @IsString()
    @Matches(/^[A-HJ-NPR-Z0-9]{17}$/)
    chassi?: string;

    @ApiPropertyOptional({ description: 'Novo RENAVAM com 11 dígitos.', example: '12345678901', minLength: 11, maxLength: 11 })
    @IsOptional()
    @IsString()
    @Matches(/^\d{11}$/)
    renavam?: string;

    @ApiPropertyOptional({ description: 'Novo preço, maior que zero, com até duas casas decimais.', example: 85000.5, minimum: 0.01, maximum: 9999999999.99 })
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    preco?: number;
}
