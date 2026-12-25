import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { OrderType, PaymentMode } from '../../entities/order.entity';

export class CreateOrderDto {
  @IsEnum(OrderType)
  orderType: OrderType;

  @IsEnum(PaymentMode)
  paymentMode: PaymentMode;

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  customerPhone?: string;

  @IsOptional()
  @IsString()
  deliveryAddress?: string;

  @IsOptional()
  @IsString()
  deliveryZoneId?: string;

  @IsOptional()
  @IsString()
  tableId?: string;

  @IsNotEmpty()
  @IsString()
  branchId: string;
}
