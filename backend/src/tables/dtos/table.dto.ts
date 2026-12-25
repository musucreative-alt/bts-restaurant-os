import {
  IsString,
  IsNumber,
  Min,
  IsOptional,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsArray,
} from 'class-validator';
import { TableStatus } from '../../common/enums/table-status.enum';

export class CreateTableDto {
  @IsString() number: string;
  @IsOptional() @IsString() name: string;
  @IsOptional() @IsEnum(TableStatus) status: TableStatus;
  @IsOptional() @IsNumber() @Min(1) capacity: number;
  @IsOptional() @IsString() floorPlanId: string;
  @IsOptional() @IsNumber() @Min(0) positionX: number;
  @IsOptional() @IsNumber() @Min(0) positionY: number;
  @IsOptional() @IsString() waiterId: string;
}

export class UpdateTableDto {
  @IsOptional() @IsString() name: string;
  @IsOptional() @IsEnum(TableStatus) status: TableStatus;
  @IsOptional() @IsNumber() @Min(1) capacity: number;
  @IsOptional() @IsString() floorPlanId: string;
  @IsOptional() @IsNumber() @Min(0) positionX: number;
  @IsOptional() @IsNumber() @Min(0) positionY: number;
  @IsOptional() @IsString() waiterId: string;
}

export class AssignWaiterDto {
  @IsString() waiterId: string;
}

export class MergeTablesDto {
  @IsString() targetTableId: string;
  @IsArray() @IsString({ each: true }) sourceTableIds: string[];
}

export class SplitTableDto {
  @IsString() tableId: string;
  @IsOptional() @IsBoolean() clearOrder: boolean;
}

export class TransferOrderDto {
  @IsString() orderId: string;
  @IsString() targetTableId: string;
}

export class CreateReservationDto {
  @IsString() tableId: string;
  @IsString() customerName: string;
  @IsOptional() @IsString() customerPhone: string;
  @IsNumber() @Min(1) partySize: number;
  @IsDateString() reservationAt: string;
}
