import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { VerifyPinDto } from './dto/verify-pin.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Đăng nhập tài khoản nội bộ (user_accounts)' })
  async login(@Body() dto: LoginDto) {
    const data = await this.authService.login(dto);
    return {
      success: true,
      code: 'MS01',
      message: MESSAGE_CODES.MS01,
      data,
    };
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Lấy thông tin người dùng hiện tại' })
  me(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      code: 'MS01',
      message: MESSAGE_CODES.MS01,
      data: user,
    };
  }

  @ApiBearerAuth()
  @Roles(UserRole.CASHIER, UserRole.STORE_MANAGER, UserRole.SUPER_ADMIN)
  @Post('verify-pin')
  @ApiOperation({
    summary: 'Xác thực PIN Quản lý ca cho thao tác Void Bill / xóa món > 500k',
  })
  async verifyPin(
    @Body() dto: VerifyPinDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.authService.verifyPin(dto, user);
    return {
      success: true,
      code: 'MS01',
      message: MESSAGE_CODES.MS01,
      data,
    };
  }
}
