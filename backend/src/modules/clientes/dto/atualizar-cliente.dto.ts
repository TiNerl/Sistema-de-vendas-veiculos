import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsCPF } from 'cpf-cnpj-validator/class-validator'

export class AtualizarClienteDto {
  @ApiPropertyOptional({ description: 'Novo nome do cliente.', example: 'Cliente Exemplo', minLength: 3, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'O nome deve ter no mínimo 3 caracteres' })
  @MaxLength(100, { message: 'O nome deve ter no máximo 100 caracteres' })
  nome?: string;

  @ApiPropertyOptional({ description: 'Novo CPF do cliente, com 11 dígitos.', example: '52998224725', minLength: 11, maxLength: 11 })
  @IsCPF({ message: 'Formato de CPF inválido' })
  @ApiPropertyOptional({ description: 'Novo e-mail do cliente.', example: 'cliente@example.com' })
  @IsOptional()
  @IsString()
  @MinLength(11, { message: 'O CPF deve ter exatamente 11 dígitos' })
  @MaxLength(11, { message: 'O CPF deve ter exatamente 11 dígitos' })
  cpf?: string;

  @ApiPropertyOptional({ description: 'Novo telefone do cliente.', example: '11987654321', minLength: 10, maxLength: 15 })
  @IsOptional()
  @IsEmail({}, { message: 'Formato de e-mail inválido' })
  email?: string;

  @ApiPropertyOptional({ description: 'Novo CEP com 8 dígitos.', example: '01001000', minLength: 8, maxLength: 8 })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'O telefone deve ter no mínimo 10 dígitos' })
  @MaxLength(15, { message: 'O telefone deve ter no máximo 15 dígitos' })
  telefone?: string;

  @ApiPropertyOptional({ description: 'Novo endereço do cliente.', example: 'Rua Exemplo, 100', minLength: 5, maxLength: 150 })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'O CEP deve ter exatamente 8 dígitos' })
  @MaxLength(8, { message: 'O CEP deve ter exatamente 8 dígitos' })
  cep?: string;

  @ApiPropertyOptional({ description: 'Nova cidade do cliente.', example: 'São Paulo', minLength: 2, maxLength: 50 })
  @IsOptional()
  @IsString()
  @MinLength(5, { message: 'O endereço deve ter no mínimo 5 caracteres' })
  @MaxLength(150, { message: 'O endereço deve ter no máximo 150 caracteres' })
  endereco?: string;

  @ApiPropertyOptional({ description: 'Nova sigla de estado, com dois caracteres.', example: 'SP', minLength: 2, maxLength: 2 })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'A cidade deve ter no mínimo 2 caracteres' })
  @MaxLength(50, { message: 'A cidade deve ter no máximo 50 caracteres' })
  cidade?: string;

  @ApiPropertyOptional({ description: 'Novo documento do cliente.', example: 'DOC-EXEMPLO-001', minLength: 5, maxLength: 20 })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'O estado deve ter exatamente 2 caracteres (ex: SP)' })
  @MaxLength(2, { message: 'O estado deve ter exatamente 2 caracteres (ex: SP)' })
  estado?: string;

  @IsOptional()
  @IsString()
  @MinLength(5, { message: 'O documento deve ter no mínimo 5 caracteres' })
  @MaxLength(20, { message: 'O documento deve ter no máximo 20 caracteres' })
  documento?: string;
}