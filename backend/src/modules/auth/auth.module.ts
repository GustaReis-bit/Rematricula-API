import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Aluno } from '../aluno/aluno.entity';
import { UsuarioModule } from '../usuario/usuario.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { TentativasService } from './tentativas.service';

@Module({
  imports: [
    PassportModule,
    UsuarioModule,
    TypeOrmModule.forFeature([Aluno]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<JwtSignOptions['expiresIn']>('JWT_EXPIRES_IN', '1h') },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, TentativasService],
  // Os convites da importação de alunos usam o mesmo link do "esqueci minha senha"
  exports: [AuthService],
})
export class AuthModule {}
