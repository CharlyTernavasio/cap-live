import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'admin@cap.demo' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'cap2026!' })
  @IsString()
  password: string;
}
