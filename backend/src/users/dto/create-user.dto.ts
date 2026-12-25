import { IsEmail, IsString, MinLength, IsOptional, IsIn, IsArray } from 'class-validator';
import { UserRole } from '../../entities/user.entity';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @IsIn(Object.values(UserRole), { message: 'Invalid role' })
  role: UserRole;

  @IsOptional()
  @IsString()
  restaurantId?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  branchIds?: string[];
}
