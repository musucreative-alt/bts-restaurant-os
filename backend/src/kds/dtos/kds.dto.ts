import { IsString, IsEnum, IsOptional, IsNumber, Min } from 'class-validator';
import { KdsItemStatus } from '../../common/enums/kds-item-status.enum';

export class UpdateKdsItemStatusDto {
  @IsString() id: string;
  @IsEnum(KdsItemStatus) status: KdsItemStatus;
  @IsOptional() @IsString() reason?: string;
}

export class StartKdsItemDto {
  @IsString() id: string;
}

export class KdsQueueDto {
  @IsOptional() @IsString() station: string;
  @IsOptional() @IsString() status: string;
}

export class NotifyWaiterDto {
  @IsString() id: string;
}
