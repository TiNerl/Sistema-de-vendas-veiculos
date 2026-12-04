import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { StatusVeiculo } from '../veiculo-status.enum';

export class AtualizarStatusVeiculoDto {
    @ApiProperty({ description: 'Status solicitado. Esta operação manual aceita apenas em_manutencao.', enum: StatusVeiculo, example: StatusVeiculo.EM_MANUTENCAO })
    @IsEnum(StatusVeiculo)
    status: StatusVeiculo;
}