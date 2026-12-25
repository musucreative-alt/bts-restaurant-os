import {
  IsEnum,
  IsOptional,
  IsString,
  IsArray,
  ValidateNested,
  IsNumber,
  Min,
  Max,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderType } from '../../common/enums/order-type.enum';

export class CreateOrderItemDto {
  @IsString() productId: string;
  @IsString() name: string;
  @IsNumber() @Min(0) unitPriceCents: number;
  @IsNumber() @Min(1) qty: number;
  @IsOptional() @IsString() variation: string;
  @IsOptional() @IsString() addOns: string;
  @IsOptional() @IsString() specialInstructions: string;
  @IsOptional() @IsString() kitchenStation: string;
  @IsOptional() @IsNumber() @Min(0) priority: number;
}

export class CreateOrderDto {
  @IsEnum(OrderType) type: OrderType;
  @IsOptional() @IsString() tableId: string;
  @IsOptional() @IsString() waiterId: string;
  @IsOptional() @IsString() customerName: string;
  @IsOptional() @IsString() customerPhone: string;
  @IsOptional() @IsString() deliveryAddress: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => CreateOrderItemDto) items: CreateOrderItemDto[];
  @IsOptional() @IsString() taxMode: 'intra' | 'inter';
  @IsOptional() @IsNumber() @Min(0) @Max(100) gstRatePercent: number;
  @IsOptional() @IsBoolean() isOffline: boolean;
  @IsOptional() @IsString() deviceId: string;
  @IsOptional() @IsString() idempotencyKey: string;
}
