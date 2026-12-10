import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MonitoramentoModule } from './modules/monitoramento/monitoramento.module';
import { EmailModule } from './modules/email/email.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { TrocaDeSenhaGuard } from './common/guards/troca-de-senha.guard';
import { opcoesDoBanco } from './config/database.config';
import { validateEnv } from './config/env.validation';
import { AlunoModule } from './modules/aluno/aluno.module';
import { AuditoriaModule } from './modules/auditoria/auditoria.module';
import { AuthModule } from './modules/auth/auth.module';
import { CursoModule } from './modules/curso/curso.module';
import { DisciplinaModule } from './modules/disciplina/disciplina.module';
import { MatriculaModule } from './modules/matricula/matricula.module';
import { PeriodoModule } from './modules/periodo/periodo.module';
import { StatusController } from './modules/status/status.controller';
import { PreRequisitoModule } from './modules/prerequisito/prerequisito.module';
import { TurmaModule } from './modules/turma/turma.module';
import { UsuarioModule } from './modules/usuario/usuario.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      // Os testes apagam o banco: nunca podem enxergar a DATABASE_URL do .env
      ignoreEnvFile: process.env.NODE_ENV === 'test',
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...opcoesDoBanco({
          DATABASE_URL: config.getOrThrow<string>('DATABASE_URL'),
          DB_SSL: config.get<string>('DB_SSL'),
          DB_LOGGING: config.get<string>('DB_LOGGING'),
        }),
        autoLoadEntities: true,
      }),
    }),

    EmailModule,
    MonitoramentoModule,
    AuthModule,
    UsuarioModule,
    PeriodoModule,
    AlunoModule,
    CursoModule,
    DisciplinaModule,
    PreRequisitoModule,
    TurmaModule,
    MatriculaModule,
    AuditoriaModule,
  ],
  controllers: [StatusController],
  providers: [
    // Ordem importa: primeiro autentica (JWT), depois verifica o papel (roles)
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TrocaDeSenhaGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
