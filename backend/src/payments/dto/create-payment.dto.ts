export class CreatePaymentDto {
  orderId: string;
  gateway: 'razorpay' | 'cashfree';
  amount: number;
}
