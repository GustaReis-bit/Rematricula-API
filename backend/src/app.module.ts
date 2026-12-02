import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { validateEnv } from './config/env.validation';
import { AlunoModule } from './modules/aluno/aluno.module';
import { AuthModule } from './modules/auth/auth.module';
import { CursoModule } from './modules/curso/curso.module';
import { DisciplinaModule } from './modules/disciplina/disciplina.module';
import { MatriculaModule } from './modules/matricula/matricula.module';
import { PeriodoModule } from './modules/periodo/periodo.module';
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
        type: 'postgres',
        url: config.getOrThrow<string>('DATABASE_URL'),
        // Supabase exige SSL; um Postgres local normalmente não usa
        ssl: config.get('DB_SSL', 'true') === 'true' ? { rejectUnauthorized: false } : false,
        autoLoadEntities: true,
        // Cria/ajusta as tabelas automaticamente. Use só em desenvolvimento.
        synchronize: config.get('DB_SYNC', 'false') === 'true',
        logging: config.get('DB_LOGGING', 'false') === 'true',
        // Sem isso, uma rede instável faz a requisição ficar pendurada para sempre esperando o banco
        extra: { connectionTimeoutMillis: 10_000 },
      }),
    }),

    AuthModule,
    UsuarioModule,
    PeriodoModule,
    AlunoModule,
    CursoModule,
    DisciplinaModule,
    PreRequisitoModule,
    TurmaModule,
    MatriculaModule,
  ],
  providers: [
    // Ordem importa: primeiro autentica (JWT), depois verifica o papel (roles)
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
