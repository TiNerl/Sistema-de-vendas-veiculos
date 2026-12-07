import { IsInt, IsIn, Min, IsString, IsNotEmpty, IsOptional, Max, IsNumber } from 'class-validator'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import type { FormaPagamento } from '../venda.entity';

export class CadastrarVendaDto {
    @ApiProperty({ description: 'ID do cliente da venda.', example: 10, minimum: 1 })
    @IsNotEmpty()
    @Min(1)
    @IsInt()
    id_cliente: number;

    @ApiProperty({ description: 'ID do veículo da venda.', example: 25, minimum: 1 })
    @IsNotEmpty()
    @IsInt()
    @Min(1)
    id_veiculo: number;

    @ApiPropertyOptional({ description: 'ID do vendedor responsável. Obrigatório quando o usuário autenticado é administrador; vendedores são associados automaticamente.', example: 4, minimum: 1 })
    @IsOptional()
    @IsInt()
    @Min(1)
    id_usuario_responsavel?: number;

    @ApiProperty({ description: 'Forma de pagamento.', enum: ['a_vista', 'pix', 'financiamento', 'consorcio'], example: 'pix' })
    @IsNotEmpty()
    @IsString()
    @IsIn(['a_vista', 'pix', 'financiamento', 'consorcio'])
    forma_pagamento: FormaPagamento;

    @ApiPropertyOptional({ description: 'Percentual de desconto aplicado.', example: 5, minimum: 0, maximum: 100 })
    @Min(0)
    @Max(100)
    @IsOptional()
    @IsNumber({maxDecimalPlaces: 2})
    percentual_desconto?: number;
}