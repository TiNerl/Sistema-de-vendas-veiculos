import { Transform } from 'class-transformer';
import {
    IsIn,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const ANO_ATUAL = new Date().getFullYear();

export class CriarVeiculoDto {
    @ApiProperty({ description: 'Marca do veículo.', example: 'Marca Exemplo', maxLength: 100 })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    marca: string;

    @ApiProperty({ description: 'Modelo do veículo.', example: 'Modelo Exemplo', maxLength: 100 })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    modelo: string;

    @ApiProperty({ description: 'Versão do veículo.', example: 'Versão 1.0', maxLength: 100 })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    versao: string;

    @ApiProperty({ description: 'Ano de fabricação/modelo, entre 1886 e o ano atual.', example: 2022, minimum: 1886 })
    @IsInt()
    @Min(1886)
    @Max(ANO_ATUAL)
    ano: number;

    @ApiProperty({ description: 'Cor do veículo.', example: 'Prata', maxLength: 50 })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    cor: string;

    @ApiProperty({ description: 'Quilometragem do veículo.', example: 25000, minimum: 0, maximum: 2000000 })
    @IsInt()
    @Min(0)
    @Max(2000000)
    quilometragem: number;

    @ApiProperty({ description: 'Tipo de combustível.', enum: ['gasolina', 'etanol', 'flex', 'diesel', 'eletrico', 'hibrido'], example: 'flex' })
    @IsString()
    @IsIn(['gasolina', 'etanol', 'flex', 'diesel', 'eletrico', 'hibrido'])
    combustivel: string;

    @ApiProperty({ description: 'Tipo de câmbio.', enum: ['manual', 'automatico', 'cvt', 'automatizado'], example: 'automatico' })
    @IsString()
    @IsIn(['manual', 'automatico', 'cvt', 'automatizado'])
    cambio: string;

    @ApiProperty({ description: 'Placa no padrão antigo ou Mercosul; a aplicação normaliza letras e hífen.', example: 'ABC1D23', pattern: '^(?:[A-Z]{3}\\d{4}|[A-Z]{3}\\d[A-Z0-9]\\d{2})$' })
    @Transform(({ value }) =>
        typeof value === 'string' ? value.replace(/-/g, '').trim().toUpperCase() : value,
    )
    @IsString()
    @Matches(/^(?:[A-Z]{3}\d{4}|[A-Z]{3}\d[A-Z0-9]\d{2})$/)
    placa: string;

    @ApiProperty({ description: 'Chassi com 17 caracteres.', example: '9BWZZZ377VT004251', minLength: 17, maxLength: 17 })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
    @IsString()
    @Matches(/^[A-HJ-NPR-Z0-9]{17}$/)
    chassi: string;

    @ApiProperty({ description: 'RENAVAM com 11 dígitos.', example: '12345678901', minLength: 11, maxLength: 11 })
    @IsString()
    @Matches(/^\d{11}$/)
    renavam: string;

    @ApiProperty({ description: 'Preço do veículo, maior que zero, com até duas casas decimais.', example: 85000.5, minimum: 0.01, maximum: 9999999999.99 })
    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0.01)
    @Max(9999999999.99)
    preco: number;
}
