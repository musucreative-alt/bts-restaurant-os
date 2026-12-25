import {
  IsString,
  IsNumber,
  Min,
  IsOptional,
  IsBoolean,
} from 'class-validator';
import { PaymentStatus } from '../../common/enums/payment-status.enum';

export class ApplyDiscountDto {
  @IsString() orderId: string;
  @IsNumber() @Min(0) amountCents: number;
  @IsOptional() @IsString() reason: string;
  @IsOptional() @IsString() approvedBy: string;
}

export class ApplyCouponDto {
  @IsString() orderId: string;
  @IsString() code: string;
  @IsOptional() @IsString() approvedBy: string;
}

export class SetComplimentaryDto {
  @IsString() orderId: string;
  @IsString() orderItemId: string;
  @IsOptional() @IsBoolean() complimentary: boolean;
  @IsOptional() @IsString() reason: string;
  @IsOptional() @IsString() approvedBy: string;
}

export class CreatePaymentDto {
  @IsString() orderId: string;
  @IsString() method: string;
  @IsNumber() @Min(0) amountCents: number;
  @IsOptional() @IsString() transactionId: string;
  @IsOptional() @IsString() reference: string;
  @IsOptional() @IsString() idempotencyKey: string;
}

export class HoldResumeOrderDto {
  @IsString() orderId: string;
}

export class ReprintReceiptDto {
  @IsString() orderId: string;
  @IsOptional() @IsString() printerType: 'receipt' | 'kitchen';
  @IsOptional() @IsBoolean() force: boolean;
}

export class VoidOrderDto {
  @IsString() orderId: string;
  @IsString() reason: string;
  @IsString() approvedBy: string;
}

export class RefundPaymentDto {
  @IsString() paymentId: string;
  @IsString() reason: string;
  @IsString() approvedBy: string;
  @IsOptional() @IsNumber() @Min(0) amountCents: number;
}

export class OpenCashDrawerDto {
  @IsString() sessionId: string;
  @IsOptional() @IsString() reason: string;
  @IsOptional() @IsString() triggeredBy: string;
}

export class CloseCashDrawerSessionDto {
  @IsString() sessionId: string;
  @IsNumber() closingBalanceCents: number;
  @IsString() closedBy: string;
}
