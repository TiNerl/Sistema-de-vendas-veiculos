import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
//import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { AuthModule } from './modules/auth/auth.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientesModule } from './modules/clientes/clientes.module';
import { VeiculosModule } from './modules/veiculos/veiculos.module';
import { VendasModule } from './modules/vendas/vendas.module';
import { RelatoriosModule } from './modules/relatorios/relatorios.module';
import { AuditoriaModule } from './modules/auditoria/auditoria.module';


//export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    CacheModule.register({ isGlobal: true }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com
    // ObserveModule.forRoot({
    //   appKey: 'YOUR_APP_KEY',
    //   appSecret: 'YOUR_APP_SECRET',
    //   serviceId: 'backend',
    // }),
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.getOrThrow<string>('DB_HOST'),
        port: Number(config.get('DB_PORT') ?? 5432),
        database: config.getOrThrow<string>('DB_NAME'),
        username: config.getOrThrow<string>('DB_USER'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        ssl: { rejectUnauthorized: false },
	autoLoadEntities: true,
        synchronize: true, //o valor da branch dev está como false, não sei por que.
        migrations: [__dirname + '/database/migrations/*{.ts,.js}'], // Vou manter 
        migrationsRun: true, // manter também
      }),
    }),
    UsuariosModule,
    AuthModule,
    ClientesModule,
    VeiculosModule,
    VendasModule,
    RelatoriosModule,
    AuditoriaModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
