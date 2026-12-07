import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsCPF } from 'cpf-cnpj-validator/class-validator'

export class InativarUsuarioDto {
    @ApiProperty({ description: 'CPF do usuário a confirmar para inativação, com 11 dígitos.', example: '52998224725', minLength: 11, maxLength: 11 })
    @IsCPF({ message: 'Formato de CPF inválido' })
    @IsString()
    @IsNotEmpty()
    @MinLength(11)
    @MaxLength(11)
    cpf: string;
}