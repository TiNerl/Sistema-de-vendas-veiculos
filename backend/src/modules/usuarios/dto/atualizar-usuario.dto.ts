
import {
    IsString,
    IsNotEmpty,
    MinLength,
    MaxLength,
    IsOptional,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class AtualizarUsuarioDto {
    @ApiPropertyOptional({ description: 'Novo nome do usuário.', example: 'Pessoa Exemplo', maxLength: 100 })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    nome?: string;

    @ApiPropertyOptional({ description: 'Nova senha do usuário.', example: 'NovaSenhaFicticia123', minLength: 6, maxLength: 255, writeOnly: true })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MinLength(6)
    @MaxLength(255)
    senha?: string;
}
