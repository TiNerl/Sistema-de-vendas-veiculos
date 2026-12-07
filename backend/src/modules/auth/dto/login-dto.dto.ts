import 'reflect-metadata'
import { ApiProperty } from '@nestjs/swagger';
import { IsCPF } from 'cpf-cnpj-validator/class-validator'
import { IsNotEmpty, IsString, MinLength } from 'class-validator'

export class LoginDto {
    @ApiProperty({ description: 'CPF do usuário cadastrado.', example: '52998224725', minLength: 11, maxLength: 11 })
    @IsCPF()
    @IsNotEmpty()
    cpf: string

    @ApiProperty({ description: 'Senha cadastrada para o usuário.', example: 'SenhaFicticia123', minLength: 6 })
    @IsString()
    @IsNotEmpty()
    @MinLength(6)
    senha: string
}