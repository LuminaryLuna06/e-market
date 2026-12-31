import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const expiresSeconds = Number(
          configService.get<string>('JWT_EXPIRES_IN_SECONDS', '43200'),
        );
        return {
          secret: configService.get<string>(
            'JWT_SECRET',
            'emarket-dev-secret-change-in-production',
          ),
          signOptions: {
            expiresIn: Number.isFinite(expiresSeconds) && expiresSeconds > 0
              ? expiresSeconds
              : 43200,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
