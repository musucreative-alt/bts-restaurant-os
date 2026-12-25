import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { Payment } from './entities/payment.entity';
import { Coupon } from './entities/coupon.entity';
import { CashDrawerSession } from './entities/cash-drawer-session.entity';
import { CashDrawerEvent } from './entities/cash-drawer-event.entity';
import { OfflineSync } from './entities/offline-sync.entity';
import { CreateOrderDto } from './dtos/create-order.dto';
import { AddItemDto } from './dtos/add-item.dto';
import {
  ApplyDiscountDto,
  ApplyCouponDto,
  SetComplimentaryDto,
  CreatePaymentDto,
  HoldResumeOrderDto,
  ReprintReceiptDto,
  VoidOrderDto,
  RefundPaymentDto,
  OpenCashDrawerDto,
  CloseCashDrawerSessionDto,
} from './dtos/payment.dto';
import { computeGst } from '../common/utils/gst';
import { OrderStatus } from '../common/enums/order-status.enum';
import { OrderType } from '../common/enums/order-type.enum';
import { TableStatus } from '../common/enums/table-status.enum';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { KdsService } from '../kds/kds.service';
import { PrintingService } from '../printing/printing.service';
import { Table } from '../tables/entities/table.entity';

interface OrderItemInput {
  productId: string;
  name: string;
  unitPriceCents: number;
  qty: number;
  variation?: string;
  addOns?: string;
  specialInstructions?: string;
  kitchenStation?: string;
  priority?: number;
}

@Injectable()
export class PosService {
  constructor(
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(OrderItem) private items: Repository<OrderItem>,
    @InjectRepository(Payment) private payments: Repository<Payment>,
    @InjectRepository(Coupon) private coupons: Repository<Coupon>,
    @InjectRepository(CashDrawerSession)
    private drawerSessions: Repository<CashDrawerSession>,
    @InjectRepository(CashDrawerEvent)
    private drawerEvents: Repository<CashDrawerEvent>,
    @InjectRepository(OfflineSync)
    private offlineSync: Repository<OfflineSync>,
    @InjectRepository(Table) private tables: Repository<Table>,
    @Inject(forwardRef(() => KdsService)) private kds: KdsService,
    @Inject(forwardRef(() => PrintingService)) private printing: PrintingService,
  ) {}

  async createOrder(dto: CreateOrderDto) {
    if (dto.idempotencyKey) {
      const existing = await this.orders.findOne({ where: { idempotencyKey: dto.idempotencyKey } });
      if (existing) {
        return { duplicate: true, order: existing };
      }
    }

    if (dto.type === OrderType.DINE_IN && dto.tableId) {
      const table = await this.tables.findOne({ where: { id: dto.tableId } });
      if (!table) {
        throw new NotFoundException('Table not found');
      }
      if (table.status !== TableStatus.AVAILABLE && table.status !== TableStatus.RESERVED) {
        throw new BadRequestException(`Table is ${table.status}`);
      }
      table.status = TableStatus.OCCUPIED;
      await this.tables.save(table);
    }

    const order = this.orders.create({
      id: randomUUID(),
      orderNumber: this.nextOrderNumber(),
      idempotencyKey: dto.idempotencyKey ?? undefined,
      type: dto.type,
      tableId: dto.tableId ?? null,
      waiterId: dto.waiterId ?? null,
      customerName: dto.customerName ?? null,
      customerPhone: dto.customerPhone ?? null,
      deliveryAddress: dto.deliveryAddress ?? null,
      status: OrderStatus.OPEN,
      taxMode: dto.taxMode ?? 'intra',
      gstRatePercent: dto.gstRatePercent ?? 5,
      isOffline: dto.isOffline ?? false,
      deviceId: dto.deviceId ?? null,
    });

    const inputs: OrderItemInput[] = (dto.items || []).map((i) => ({
      productId: i.productId,
      name: i.name,
      unitPriceCents: i.unitPriceCents,
      qty: i.qty,
      variation: i.variation ?? null,
      addOns: i.addOns ?? null,
      specialInstructions: i.specialInstructions ?? null,
      kitchenStation: i.kitchenStation ?? null,
      priority: i.priority ?? 0,
    }));

    const savedOrder = await this.orders.save(order);
    await this.attachItems(savedOrder, inputs);
    await this.recompute(savedOrder.id);

    if (dto.type === OrderType.DINE_IN && dto.tableId) {
      const table = await this.tables.findOne({ where: { id: dto.tableId } });
      if (!table) {
        throw new NotFoundException('Table not found');
      }
      table.currentOrderId = savedOrder.id;
      await this.tables.save(table);
    }

    if (dto.isOffline) {
      await this.offlineSync.save({
        id: randomUUID(),
        entityType: 'order',
        entityId: savedOrder.id,
        payload: JSON.stringify({ order: savedOrder }),
        status: 'pending',
      });
    }

    await this.kds.createTicketItems(savedOrder.id, inputs);
    return { duplicate: false, order: await this.getOrder(savedOrder.id) };
  }

  async addItems(dto: AddItemDto) {
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.status === OrderStatus.VOIDED || order.status === OrderStatus.REFUNDED) {
      throw new BadRequestException('Cannot modify a voided/refunded order');
    }
    const inputs: OrderItemInput[] = (dto.items || []).map((i) => ({
      productId: i.productId,
      name: i.name,
      unitPriceCents: i.unitPriceCents,
      qty: i.qty,
      variation: i.variation ?? null,
      addOns: i.addOns ?? null,
      specialInstructions: i.specialInstructions ?? null,
      kitchenStation: i.kitchenStation ?? null,
      priority: i.priority ?? 0,
    }));
    await this.attachItems(order, inputs);
    await this.recompute(order.id);
    await this.kds.createTicketItems(order.id, inputs);
    return this.getOrder(order.id);
  }

  async applyDiscount(dto: ApplyDiscountDto) {
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    order.discountCents = (order.discountCents || 0) + dto.amountCents;
    await this.orders.save(order);
    await this.recompute(order.id);
    return this.getOrder(order.id);
  }

  async applyCoupon(dto: ApplyCouponDto) {
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    const coupon = await this.coupons.findOne({ where: { code: dto.code } });
    if (!coupon || !coupon.active) {
      throw new BadRequestException('Invalid or inactive coupon');
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      throw new BadRequestException('Coupon expired');
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('Coupon usage limit reached');
    }
    if ((order.subtotalCents || 0) < coupon.minOrderCents) {
      throw new BadRequestException('Order below coupon minimum');
    }
    let discountCents = 0;
    if (coupon.type === 'percent') {
      discountCents = Math.round(((order.subtotalCents || 0) * coupon.value) / 100);
    } else {
      discountCents = coupon.value;
    }
    if (coupon.maxDiscountCents) {
      discountCents = Math.min(discountCents, coupon.maxDiscountCents);
    }
    order.discountCents = (order.discountCents || 0) + discountCents;
    await this.orders.save(order);
    coupon.usedCount = (coupon.usedCount || 0) + 1;
    await this.coupons.save(coupon);
    await this.recompute(order.id);
    return this.getOrder(order.id);
  }

  async setComplimentary(dto: SetComplimentaryDto) {
    const item = await this.items.findOne({ where: { id: dto.orderItemId } });
    if (!item) {
      throw new NotFoundException('Order item not found');
    }
    item.complimentary = dto.complimentary ?? true;
    await this.items.save(item);
    await this.recompute(item.orderId);
    return this.getOrder(item.orderId);
  }

  async addPayment(dto: CreatePaymentDto) {
    if (dto.idempotencyKey) {
      const existing = await this.payments.findOne({ where: { idempotencyKey: dto.idempotencyKey } });
      if (existing) {
        return { duplicate: true, payment: existing };
      }
    }
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    const alreadyPaid = order.paidCents || 0;
    const remaining = (order.totalCents || 0) - alreadyPaid;
    if (dto.amountCents > remaining) {
      throw new BadRequestException(`Payment exceeds remaining balance of ${remaining} cents`);
    }
    const payment = this.payments.create({
      id: randomUUID(),
      orderId: dto.orderId,
      method: dto.method,
      amountCents: dto.amountCents,
      status: PaymentStatus.COMPLETED,
      transactionId: dto.transactionId ?? null,
      reference: dto.reference ?? null,
      idempotencyKey: dto.idempotencyKey ?? null,
    });
    await this.payments.save(payment);
    order.paidCents = alreadyPaid + dto.amountCents;
    order.paymentStatus =
      order.paidCents >= (order.totalCents || 0)
        ? PaymentStatus.COMPLETED
        : PaymentStatus.PENDING;
    if (order.paymentStatus === PaymentStatus.COMPLETED) {
      order.status = OrderStatus.PAID;
    }
    await this.orders.save(order);
    return { duplicate: false, payment, order: await this.getOrder(order.id) };
  }

  async splitBill(
    orderId: string,
    dto: { splits: { orderItemIds?: string[]; amountCents?: number; tableId?: string; note?: string }[] },
  ) {
    const order = await this.orders.findOne({ where: { id: orderId }, relations: { items: true } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    const children: any[] = [];
    const remainingItemIds = new Set(order.items.map((i) => i.id));
    for (const split of dto.splits) {
      const child = this.orders.create({
        id: randomUUID(),
        orderNumber: this.nextOrderNumber(),
        type: order.type,
        tableId: split.tableId ?? order.tableId,
        waiterId: order.waiterId,
        customerName: order.customerName,
        status: OrderStatus.OPEN,
        splitFromOrderId: order.id,
        taxMode: order.taxMode,
        gstRatePercent: order.gstRatePercent,
      });
      const savedChild = await this.orders.save(child);
      if (split.orderItemIds?.length) {
        for (const itemId of split.orderItemIds) {
          if (!remainingItemIds.has(itemId)) continue;
          await this.items.update(itemId, { orderId: savedChild.id });
          remainingItemIds.delete(itemId);
        }
      }
      await this.recompute(savedChild.id);
      children.push(await this.getOrder(savedChild.id));
    }
    await this.recompute(order.id);
    return { original: await this.getOrder(order.id), children };
  }

  async holdOrder(dto: HoldResumeOrderDto) {
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    order.status = OrderStatus.HELD;
    order.heldAt = new Date();
    await this.orders.save(order);
    return this.getOrder(order.id);
  }

  async resumeOrder(dto: HoldResumeOrderDto) {
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    order.status = OrderStatus.OPEN;
    order.resumedAt = new Date();
    await this.orders.save(order);
    return this.getOrder(order.id);
  }

  async reprintReceipt(dto: ReprintReceiptDto) {
    const order = await this.getOrder(dto.orderId);
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    const job = await this.printing.printReceipt(order, { force: dto.force });
    return { orderId: order.id, job };
  }

  async voidOrder(dto: VoidOrderDto) {
    if (!dto.approvedBy) {
      throw new ForbiddenException('Manager approval required to void an order');
    }
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    order.status = OrderStatus.VOIDED;
    order.voidedAt = new Date();
    order.voidedBy = dto.approvedBy;
    order.voidReason = dto.reason;
    order.approvedBy = dto.approvedBy;
    await this.orders.save(order);
    await this.payments.update(
      { orderId: order.id, status: PaymentStatus.COMPLETED },
      { status: PaymentStatus.VOIDED },
    );
    return this.getOrder(order.id);
  }

  async refundPayment(dto: RefundPaymentDto) {
    if (!dto.approvedBy) {
      throw new ForbiddenException('Manager approval required to refund a payment');
    }
    const payment = await this.payments.findOne({ where: { id: dto.paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    const amount = dto.amountCents ?? payment.amountCents;
    if (amount > (payment.amountCents || 0) - (payment.refundedCents || 0)) {
      throw new BadRequestException('Refund exceeds payable amount');
    }
    payment.refundedCents = (payment.refundedCents || 0) + amount;
    payment.refundedBy = dto.approvedBy;
    payment.refundReason = dto.reason;
    payment.refundedAt = new Date();
    payment.status =
      payment.refundedCents >= (payment.amountCents || 0)
        ? PaymentStatus.REFUNDED
        : PaymentStatus.PENDING;
    await this.payments.save(payment);
    const order = await this.orders.findOne({ where: { id: payment.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    order.paidCents = Math.max(0, (order.paidCents || 0) - amount);
    if (order.paidCents <= 0) {
      order.status = OrderStatus.REFUNDED;
    }
    await this.orders.save(order);
    return { payment, order: await this.getOrder(order.id) };
  }

  async openCashDrawer(dto: OpenCashDrawerDto) {
    let session = await this.drawerSessions.findOne({ where: { id: dto.sessionId } });
    if (!session) {
      session = this.drawerSessions.create({
        id: dto.sessionId,
        openedBy: dto.triggeredBy ?? 'system',
        openingBalanceCents: 0,
        status: 'open',
      });
      await this.drawerSessions.save(session);
    }
    const event = this.drawerEvents.create({
      id: randomUUID(),
      sessionId: session.id,
      type: 'print_trigger',
      reason: dto.reason ?? 'cash-drawer-open',
      triggeredBy: dto.triggeredBy ?? null,
    });
    await this.drawerEvents.save(event);
    await this.printing.openCashDrawer(session.id, dto.reason);
    return { session, event };
  }

  async closeCashDrawerSession(dto: CloseCashDrawerSessionDto) {
    const session = await this.drawerSessions.findOne({ where: { id: dto.sessionId } });
    if (!session) {
      throw new NotFoundException('Cash drawer session not found');
    }
    session.closingBalanceCents = dto.closingBalanceCents;
    session.status = 'closed';
    session.closedAt = new Date();
    await this.drawerSessions.save(session);
    const event = this.drawerEvents.create({
      id: randomUUID(),
      sessionId: session.id,
      type: 'close',
      reason: 'session-close',
      triggeredBy: dto.closedBy,
    });
    await this.drawerEvents.save(event);
    return session;
  }

  async getOrder(id: string) {
    const order = await this.orders.findOne({
      where: { id },
      relations: { items: true, payments: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  async listOrders(filters?: { status?: string; tableId?: string; from?: Date; to?: Date }) {
    const where: any = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.tableId) where.tableId = filters.tableId;
    return this.orders.find({
      where,
      relations: { items: true, payments: true },
      order: { createdAt: 'DESC' },
    });
  }

  private async attachItems(order: Order, inputs: OrderItemInput[]) {
    const entities = inputs.map((input) =>
      this.items.create({
        id: randomUUID(),
        orderId: order.id,
        productId: input.productId,
        name: input.name,
        unitPriceCents: input.unitPriceCents,
        qty: input.qty,
        variation: input.variation ?? undefined,
        addOns: input.addOns ?? undefined,
        specialInstructions: input.specialInstructions ?? undefined,
        itemDiscountCents: 0,
        complimentary: false,
        kitchenStatus: 'pending',
        kitchenStation: input.kitchenStation ?? undefined,
        priority: input.priority ?? 0,
      } as Partial<OrderItem>),
    );
    await this.items.save(entities);
  }

  private async recompute(orderId: string) {
    const order = await this.orders.findOne({ where: { id: orderId }, relations: { items: true } });
    if (!order) {
      return;
    }
    let subtotalCents = 0;
    for (const item of order.items) {
      let lineCents = item.unitPriceCents * item.qty;
      if (item.addOns) {
        try {
          const addOns = JSON.parse(item.addOns);
          for (const ao of addOns) {
            lineCents += (ao.priceCents || 0) * item.qty;
          }
        } catch {
          /* ignore malformed add-ons json */
        }
      }
      if (!item.complimentary) {
        subtotalCents += lineCents;
      }
      subtotalCents -= item.itemDiscountCents || 0;
    }
    if (subtotalCents < 0) subtotalCents = 0;
    order.subtotalCents = subtotalCents;
    const taxableCents = subtotalCents - (order.discountCents || 0);
    const gst = computeGst(taxableCents, order.gstRatePercent, order.taxMode);
    order.taxableCents = gst.taxableCents;
    order.cgstCents = gst.cgstCents;
    order.sgstCents = gst.sgstCents;
    order.igstCents = gst.igstCents;
    order.totalTaxCents = gst.totalTaxCents;
    order.totalCents = gst.totalCents;
    await this.orders.save(order);
  }

  private nextOrderNumber(): string {
    const now = new Date();
    const stamp = now.toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `ORD-${stamp}-${rand}`;
  }
}
