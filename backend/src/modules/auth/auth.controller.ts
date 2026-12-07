import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UsuarioAutenticado } from '../usuarios/usuarios.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login-dto.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LocalAuthGuard } from './guards/local-auth.guard';

type RequisicaoAutenticada = {
  user: UsuarioAutenticado;
};

@Controller('auth')
@ApiTags('Autenticação')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @ApiOperation({
    summary: 'Autenticar usuário',
    description: 'Valida CPF e senha e retorna um token JWT. Não exige token prévio.',
  })
  @ApiBody({ type: LoginDto })
  @ApiCreatedResponse({
    description: 'Credenciais válidas.',
    schema: {
      type: 'object',
      properties: { accessToken: { type: 'string', example: '<token-jwt-retornado-pelo-login>' } },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Credenciais inválidas ou usuário inativo.' })
  login(@Req() request: RequisicaoAutenticada) {
    return this.authService.login(request.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('perfil')
  @ApiBearerAuth('bearerAuth')
  @ApiOperation({
    summary: 'Consultar o perfil autenticado',
    description: 'Retorna os dados do usuário autenticado. Requer JWT válido; não há restrição adicional de perfil.',
  })
  @ApiOkResponse({ description: 'Dados do usuário autenticado, sem senha.' })
  @ApiUnauthorizedResponse({ description: 'Token ausente, inválido ou expirado.' })
  perfil(@Req() request: RequisicaoAutenticada) {
    return request.user;
  }
}