import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { RecordStatus, UserRole } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { VerifyPinDto } from './dto/verify-pin.dto';
import { JwtPayload } from './jwt.strategy';

interface UserAccountProjection {
  userId: bigint;
  userCode: string;
  username: string;
  fullName: string;
  passwordHash: string;
  pinHash: string | null;
  role: string;
  storeId: bigint | null;
  warehouseId: bigint | null;
  status: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<{
    accessToken: string;
    user: AuthenticatedUser;
  }> {
    const account: UserAccountProjection | null =
      await this.prisma.userAccount.findUnique({
        where: { username: dto.username.trim() },
        select: {
          userId: true,
          userCode: true,
          username: true,
          fullName: true,
          passwordHash: true,
          pinHash: true,
          role: true,
          storeId: true,
          warehouseId: true,
          status: true,
        },
      });

    if (!account || account.status !== RecordStatus.ACTIVE) {
      throw new UnauthorizedException({
        code: 'MS07',
        message: MESSAGE_CODES.MS07,
      });
    }

    const passwordMatched = await bcrypt.compare(
      dto.password,
      account.passwordHash,
    );

    if (!passwordMatched) {
      throw new UnauthorizedException({
        code: 'MS07',
        message: MESSAGE_CODES.MS07,
      });
    }

    const user: AuthenticatedUser = this.toAuthenticatedUser(account);
    const payload: JwtPayload = {
      sub: user.userId,
      username: user.username,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return { accessToken, user };
  }

  async verifyPin(
    dto: VerifyPinDto,
    currentUser: AuthenticatedUser,
  ): Promise<{
    verified: boolean;
    approvedBy: {
      userId: string;
      userCode: string;
      username: string;
      fullName: string;
      role: string;
    };
  }> {
    const approverRoles = [UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN];

    const candidates = await this.prisma.userAccount.findMany({
      where: {
        status: RecordStatus.ACTIVE,
        role: { in: approverRoles },
        pinHash: { not: null },
        ...(dto.managerUsername
          ? { username: dto.managerUsername.trim() }
          : {}),
      },
      select: {
        userId: true,
        userCode: true,
        username: true,
        fullName: true,
        pinHash: true,
        role: true,
        storeId: true,
      },
    });

    const filteredCandidates = candidates.filter((candidate) => {
      if (candidate.role === UserRole.SUPER_ADMIN) {
        return true;
      }
      if (!currentUser.storeId || candidate.storeId === null) {
        return true;
      }
      return candidate.storeId.toString() === currentUser.storeId;
    });

    for (const candidate of filteredCandidates) {
      if (!candidate.pinHash) {
        continue;
      }
      const matched = await bcrypt.compare(dto.pin, candidate.pinHash);
      if (matched) {
        return {
          verified: true,
          approvedBy: {
            userId: candidate.userId.toString(),
            userCode: candidate.userCode,
            username: candidate.username,
            fullName: candidate.fullName,
            role: candidate.role,
          },
        };
      }
    }

    throw new UnauthorizedException({
      code: 'MS08',
      message: MESSAGE_CODES.MS08,
    });
  }

  private toAuthenticatedUser(account: UserAccountProjection): AuthenticatedUser {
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
