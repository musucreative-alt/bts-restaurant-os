import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import { PaymentGateway } from '../entities/payment.entity';
import { Payment } from '../entities/payment.entity';
import { Order } from '../entities/order.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    private readonly config: ConfigService,
  ) {}

  private razorpay() {
    const keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) {
      throw new Error('Razorpay not configured');
    }
    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  }

  async createOrder(dto: CreatePaymentDto, user: any) {
    const order = await this.orderRepo.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.paymentStatus === 'paid') {
      throw new ForbiddenException('Already paid');
    }
    const amountIn = Math.round(Number(dto.amount) * 100);
    const receipt = 'rcp_' + order.orderNumber;

    let gatewayOrderId: string = '';
    let meta: Record<string, any> = {};

    if (dto.gateway === 'razorpay') {
      const rz = this.razorpay();
      const created = await rz.orders.create({
        amount: amountIn,
        currency: 'INR',
        receipt,
        notes: { orderId: order.id, orderNumber: order.orderNumber },
      });
      gatewayOrderId = created.id;
      meta.keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    } else if (dto.gateway === 'cashfree') {
      const base =
        this.config.get<string>('CASHFREE_ENV') === 'PROD'
          ? 'https://api.cashfree.com'
          : 'https://sandbox.cashfree.com';
      const res = await fetch(`${base}/pg/orders`, {
        method: 'POST',
        headers: {
          'X-Client-Id': this.config.get<string>('CASHFREE_APP_ID') ?? '',
          'X-Client-Secret': this.config.get<string>('CASHFREE_SECRET_KEY') ?? '',
          'X-Api-Version': '2023-08-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          order_amount: amountIn,
          order_currency: 'INR',
          order_id: receipt,
          customer_details: {
            customer_phone: order.customerPhone,
            customer_name: order.customerName,
            customer_email: '',
          },
          order_note: 'Order ' + order.orderNumber,
          return_url:
            this.config.get<string>('PUBLIC_BASE_URL') ?? 'http://localhost:3000' +
            '/payment/success',
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error('Cashfree order failed: ' + text);
      }
      const data = await res.json();
      gatewayOrderId = data.order_id || data.id;
      meta.cfOrderId = gatewayOrderId;
    } else {
      throw new Error('Unsupported gateway');
    }

    const payment = this.paymentRepo.create({
      orderId: dto.orderId,
      gateway: dto.gateway as PaymentGateway,
      gatewayOrderId,
      amount: Number(dto.amount),
      currency: 'INR',
      status: 'pending',
    });
    await this.paymentRepo.save(payment);

    return {
      paymentId: gatewayOrderId,
      gatewayOrderId,
      amount: Number(dto.amount),
      currency: 'INR',
      gateway: dto.gateway,
      meta,
    };
  }

  async handleRazorpayWebhook(req: any) {
    const secret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET') ?? '';
    const sig = req.headers['x-razorpay-signature'] ?? '';
    const rawBody = req.rawBody ?? '';
    const expected = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');
    if (expected !== sig) {
      return { status: 401, body: { error: 'Invalid signature' } };
    }
    const payload = JSON.parse(rawBody || '{}');
    if (payload.event === 'payment.captured') {
      const p = payload.payload.payment.entity;
      return this.markPaid('razorpay', p.order_id, p.id, JSON.stringify(payload));
    }
    return { ok: true };
  }

  async handleCashfreeWebhook(req: any) {
    const secret = this.config.get<string>('CASHFREE_WEBHOOK_SECRET') ?? '';
    const sig = req.headers['x-webhook-signature'] ?? '';
    const ts = req.headers['x-webhook-timestamp'] ?? '';
    const rawBody = req.rawBody ?? '';
    const expected = crypto
      .createHmac('sha256', secret)
      .update(ts + rawBody)
      .digest('hex');
    if (expected !== sig) {
      return { status: 401, body: { error: 'Invalid signature' } };
    }
    const payload = JSON.parse(rawBody || '{}');
    const orderId = payload.order?.order_id || payload.order_id;
    const paymentId = payload.payment?.payment_id || payload.payment_id;
    if (orderId) {
      return this.markPaid('cashfree', orderId, paymentId, JSON.stringify(payload));
    }
    return { ok: true };
  }

  private async markPaid(
    gateway: string,
    gatewayOrderId: string,
    gatewayPaymentId: string | null,
    rawWebhook: string,
  ) {
    const payment = await this.paymentRepo.findOne({
      where: { gatewayOrderId },
    });
    if (!payment) {
      return { error: 'Payment not found' };
    }
    payment.status = 'paid';
    if (gatewayPaymentId) {
      payment.gatewayPaymentId = gatewayPaymentId;
    }
    payment.verifiedAt = new Date();
    payment.rawWebhook = rawWebhook;
    await this.paymentRepo.save(payment);

    const order = await this.orderRepo.findOne({ where: { id: payment.orderId } });
    if (order) {
      order.paymentStatus = 'paid' as any;
      if (gatewayPaymentId) {
        order.paymentId = gatewayPaymentId;
      }
      await this.orderRepo.save(order);
    }
    return { payment, order };
  }

  async list(orderId?: string) {
    const where: Record<string, any> = {};
    if (orderId) where.orderId = orderId;
    return this.paymentRepo.find({ where, order: { createdAt: 'DESC' } });
  }
}
