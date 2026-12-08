import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: [
      'https://sistema-de-vendas-veiculos-frontend.vercel.app', // Vercel url
      'http://localhost:5173',           // dev local
    ],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

// # Atentarse-se a linha abaixo, houve um problema de merge abaixo daqui
  const swaggerConfig = new DocumentBuilder()
    .setTitle('AutoSeller API')
    .setDescription(
      'API do sistema AutoSeller para gerenciamento de veículos, estoque, clientes, usuários, vendas e relatórios.',
    )
    .setVersion('0.0.1')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Informe o token JWT obtido no endpoint POST /auth/login.',
      },
      'bearerAuth',
    )
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument, {
    jsonDocumentUrl: 'docs-json',
    customSiteTitle: 'AutoSeller API — Documentação',
  });

//  await app.listen(3000); # Linha retirada para evitar redundância, em teste.
// # O conflito termina aqui
  await app.listen(process.env.PORT || 3000); //injeta a variável "port" do render, realocado para ultima linha do bootstrap para evitar erros

}
bootstrap();
