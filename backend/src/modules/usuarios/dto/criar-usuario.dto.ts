import { IsString, IsNotEmpty, MinLength, MaxLength, IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsCPF } from 'cpf-cnpj-validator/class-validator'

import type { Perfil } from '../usuario.entity';

export class CriarUsuarioDto {
  @ApiProperty({ description: 'Nome do usuário.', example: 'Pessoa Exemplo', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nome: string;

  @ApiProperty({ description: 'CPF do usuário, com 11 dígitos.', example: '52998224725', minLength: 11, maxLength: 11 })
  @IsCPF({ message: 'Formato de CPF inválido' })
  @ApiProperty({ description: 'Senha do usuário.', example: 'SenhaFicticia123', minLength: 6, maxLength: 255, writeOnly: true })
  @IsString()
  @IsNotEmpty()
  @MinLength(11)
  @MaxLength(11)
  cpf: string;

  @ApiProperty({ description: 'Perfil atribuído ao usuário.', enum: ['admin', 'vendedor'], example: 'vendedor' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(255)
  senha: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(['admin', 'vendedor'])
  perfil: Perfil;
}