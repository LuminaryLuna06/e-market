import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { RecordStatus } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  username: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>(
        'JWT_SECRET',
        'emarket-dev-secret-change-in-production',
      ),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    let userId: bigint;
    try {
      userId = BigInt(payload.sub);
    } catch {
      throw new UnauthorizedException({
        code: 'MS05',
        message: MESSAGE_CODES.MS05,
      });
    }

    const account = await this.prisma.userAccount.findUnique({
      where: { userId },
      select: {
        userId: true,
        userCode: true,
        username: true,
        fullName: true,
        role: true,
        storeId: true,
        warehouseId: true,
        status: true,
      },
    });

    if (!account || account.status !== RecordStatus.ACTIVE) {
      throw new UnauthorizedException({
        code: 'MS05',
        message: MESSAGE_CODES.MS05,
      });
    }

    return {
      userId: account.userId.toString(),
      userCode: account.userCode,
      username: account.username,
      fullName: account.fullName,
      role: account.role,
      storeId: account.storeId !== null ? account.storeId.toString() : null,
      warehouseId:
        account.warehouseId !== null ? account.warehouseId.toString() : null,
    };
  }
}
