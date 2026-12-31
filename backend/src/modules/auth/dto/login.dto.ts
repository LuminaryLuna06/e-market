import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin', description: 'Tên đăng nhập nội bộ' })
  @IsString()
  @IsNotEmpty({ message: 'Tên đăng nhập không được để trống.' })
  username: string;

  @ApiProperty({ example: 'Admin@123', description: 'Mật khẩu tài khoản' })
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu không được để trống.' })
  password: string;
}
