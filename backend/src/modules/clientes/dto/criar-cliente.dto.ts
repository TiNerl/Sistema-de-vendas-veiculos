import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { IsCPF } from 'cpf-cnpj-validator/class-validator'

export class CriarClienteDto {
  @ApiProperty({ description: 'Nome do cliente.', example: 'Cliente Exemplo', minLength: 3, maxLength: 100 })
  @IsNotEmpty({ message: 'O nome é obrigatório' })
  @IsString()
  @MinLength(3, { message: 'O nome deve ter no mínimo 3 caracteres' })
  @MaxLength(100, { message: 'O nome deve ter no máximo 100 caracteres' })
  nome: string;

  @ApiProperty({ description: 'CPF do cliente, com 11 dígitos.', example: '52998224725', minLength: 11, maxLength: 11 })
  @IsCPF({ message: 'Formato de CPF inválido' })
  @IsNotEmpty({ message: 'O CPF é obrigatório' })
  @IsString()
  @MinLength(11, { message: 'O CPF deve ter exatamente 11 dígitos' })
  @MaxLength(11, { message: 'O CPF deve ter exatamente 11 dígitos' })
  cpf: string;

  @ApiProperty({ description: 'E-mail do cliente.', example: 'cliente@example.com' })
  @IsNotEmpty({ message: 'O e-mail é obrigatório' })
  @IsEmail({}, { message: 'Formato de e-mail inválido' })
  email: string;

  @ApiProperty({ description: 'Telefone do cliente, com 10 a 15 caracteres.', example: '11987654321', minLength: 10, maxLength: 15 })
  @IsNotEmpty({ message: 'O telefone é obrigatório' })
  @IsString()
  @MinLength(10, { message: 'O telefone deve ter no mínimo 10 dígitos' })
  @MaxLength(15, { message: 'O telefone deve ter no máximo 15 dígitos' })
  telefone: string;

  @ApiProperty({ description: 'CEP com 8 dígitos.', example: '01001000', minLength: 8, maxLength: 8 })
  @IsNotEmpty({ message: 'O CEP é obrigatório' })
  @IsString()
  @MinLength(8, { message: 'O CEP deve ter exatamente 8 dígitos' })
  @MaxLength(8, { message: 'O CEP deve ter exatamente 8 dígitos' })
  cep: string;

  @ApiProperty({ description: 'Endereço do cliente.', example: 'Rua Exemplo, 100', minLength: 5, maxLength: 150 })
  @IsNotEmpty({ message: 'O endereço é obrigatório' })
  @IsString()
  @MinLength(5, { message: 'O endereço deve ter no mínimo 5 caracteres' })
  @MaxLength(150, { message: 'O endereço deve ter no máximo 150 caracteres' })
  endereco: string;

  @ApiProperty({ description: 'Cidade do cliente.', example: 'São Paulo', minLength: 2, maxLength: 50 })
  @IsNotEmpty({ message: 'A cidade é obrigatória' })
  @IsString()
  @MinLength(2, { message: 'A cidade deve ter no mínimo 2 caracteres' })
  @MaxLength(50, { message: 'A cidade deve ter no máximo 50 caracteres' })
  cidade: string;

  @ApiProperty({ description: 'Sigla do estado com dois caracteres.', example: 'SP', minLength: 2, maxLength: 2 })
  @IsNotEmpty({ message: 'O estado é obrigatório' })
  @IsString()
  @MinLength(2, { message: 'O estado deve ter exatamente 2 caracteres (ex: SP)' })
  @MaxLength(2, { message: 'O estado deve ter exatamente 2 caracteres (ex: SP)' })
  estado: string;

  @ApiProperty({ description: 'Documento do cliente.', example: 'DOC-EXEMPLO-001', minLength: 5, maxLength: 20 })
  @IsNotEmpty({ message: 'O documento é obrigatório' })
  @IsString()
  @MinLength(5, { message: 'O documento deve ter no mínimo 5 caracteres' })
  @MaxLength(20, { message: 'O documento deve ter no máximo 20 caracteres' })
  documento: string;
}