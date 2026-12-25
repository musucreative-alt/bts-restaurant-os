import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus, PaymentMode, PaymentStatus } from '../entities/order.entity';
import { OrderItem } from '../entities/orderItem.entity';
import { User, UserRole } from '../entities/user.entity';
import { Branch } from '../entities/branch.entity';
import { CartService } from '../cart/cart.service';
import { ConfigService } from '@nestjs/config';
import { WhatsAppService } from '../whatsapp/whatsapp.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { AssignDeliveryDto } from './dto/assign-delivery.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    private readonly cartService: CartService,
    private readonly config: ConfigService,
    private readonly whatsApp: WhatsAppService,
    private readonly inventory: InventoryService,
  ) {}

  private gstRate() {
    const cgst = Number(this.config.get<string>('CGST_RATE') ?? 9);
    const sgst = Number(this.config.get<string>('SGST_RATE') ?? 9);
    return cgst + sgst;
  }

  async create(dto: CreateOrderDto, cartId: string, userId?: string) {
    const items = await this.cartService.getItems(cartId);
    if (!items || items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }
    const branch = await this.branchRepo.findOne({ where: { id: dto.branchId } });

    let subtotalCents = 0;
    for (const it of items) {
      subtotalCents += Number(it.price) * it.quantity;
    }
    const gstRate = this.gstRate();
    const totalTaxCents = Math.round((subtotalCents * gstRate) / 100);
    const cgstCents = Math.round(totalTaxCents / 2);
    const sgstCents = totalTaxCents - cgstCents;
    const deliveryChargeCents = Number(this.config.get<string>('DEFAULT_DELIVERY_CHARGE') ?? 0) * 100;
    const totalCents = subtotalCents + totalTaxCents + deliveryChargeCents;

    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const orderData = {
      orderNumber,
      branchId: dto.branchId,
      userId: userId ?? undefined,
      tableId: dto.tableId ?? undefined,
      orderType: dto.orderType as any,
      status: OrderStatus.PENDING,
      paymentMode: dto.paymentMode as any,
      paymentStatus: PaymentStatus.PENDING,
      subtotalCents,
      discountCents: 0,
      taxableCents: subtotalCents,
      cgstCents,
      sgstCents,
      igstCents: 0,
      totalTaxCents,
      totalCents,
      paidCents: 0,
      customerName: dto.customerName ?? undefined,
      customerPhone: dto.customerPhone ?? undefined,
      deliveryAddress: dto.deliveryAddress ?? undefined,
      taxMode: 'intra',
      gstRatePercent: gstRate,
      isOffline: false,
    };
    const order = this.orderRepo.create(orderData as unknown as Order);
    const saved = await this.orderRepo.save(order);

    const orderItems = items.map((it) =>
      this.orderItemRepo.create({
        orderId: saved.id,
        menuItemId: it.menuItemId ?? undefined,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        gstRate: it.gstRate ?? 5,
      }),
    );
    await this.orderItemRepo.save(orderItems);

    await this.cartService.clear(cartId);

    return this.findOne(saved.id, undefined as any);
  }

  async list(user: any, filters?: { branchId?: string; status?: OrderStatus }) {
    const where: any = {};
    if (filters?.branchId) where.branchId = filters.branchId;
    if (filters?.status) where.status = filters.status;

    const role = user?.role;
    if (role === UserRole.CUSTOMER) {
      where.userId = user.id;
    } else if (role === UserRole.DELIVERY_PARTNER) {
      where.deliveryPartnerId = user.id;
    } else if (role === UserRole.STAFF) {
      where.branchId = user.branchId ?? null;
    }

    return this.orderRepo.find({
      where,
      order: { createdAt: 'DESC' },
      relations: ['items', 'deliveryPartner', 'branch'],
    });
  }

  async findOne(id: string, user: any) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['items', 'deliveryPartner', 'branch', 'deliveryZone'],
    });
    if (!order) throw new NotFoundException('Order not found');
    this.enforceScope(order, user);
    return order;
  }

  async track(orderNumber: string) {
    const order = await this.orderRepo.findOne({
      where: { orderNumber },
      select: ['id', 'orderNumber', 'status', 'paymentStatus', 'updatedAt', 'totalAmount'],
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  private enforceScope(order: Order, user: any) {
    if (!user) return;
    if (user.role === UserRole.ADMIN) return;
    if (user.role === UserRole.STAFF) {
      if (order.branchId !== user.branchId) throw new ForbiddenException('Not your branch order');
      return;
    }
    if (user.role === UserRole.DELIVERY_PARTNER) {
      if (order.deliveryPartnerId !== user.id) throw new ForbiddenException('Not assigned to you');
      return;
    }
    if (user.role === UserRole.CUSTOMER) {
      if (order.userId !== user.id) throw new ForbiddenException('Not your order');
      return;
    }
  }

  async accept(id: string, user: any) {
    const order = await this.findOne(id, user);
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.STAFF) {
      throw new ForbiddenException('Only staff can accept orders');
    }
    order.status = OrderStatus.CONFIRMED;
    order.acceptedAt = new Date();
    const saved = await this.orderRepo.save(order);
    await this.whatsApp.onOrderConfirmed(saved);
    return saved;
  }

  async reject(id: string, user: any, reason: string) {
    const order = await this.findOne(id, user);
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.STAFF) {
      throw new ForbiddenException('Only staff can reject orders');
    }
    order.status = OrderStatus.REJECTED;
    order.rejectedAt = new Date();
    order.rejectionReason = reason;
    const saved = await this.orderRepo.save(order);
    await this.whatsApp.onOrderRejected(saved, reason);
    return saved;
  }

  async updateStatus(id: string, user: any, dto: UpdateOrderStatusDto) {
    const order = await this.findOne(id, user);
    if (user.role === UserRole.DELIVERY_PARTNER) {
      if (!['out_for_delivery', 'delivered'].includes(dto.status)) {
        throw new ForbiddenException('Delivery partner can only set out_for_delivery or delivered');
      }
    }
    const previousStatus = order.status;
    order.status = dto.status as OrderStatus;
    if (dto.status === 'delivered') {
      order.paymentStatus = PaymentStatus.PAID;
    }

    // Auto-deduct recipe inventory on order completion (delivered).
    if (dto.status === 'delivered' && previousStatus !== 'delivered') {
      try {
        await this.inventory.deductForOrder({
          id: order.id,
          orderNumber: order.orderNumber,
          branchId: order.branchId,
          items: (order.items ?? []).map((item) => ({
            menuItemId: item.menuItemId,
            menuItemCode: item.name,
            quantity: Number(item.quantity),
          })),
        });
      } catch (err: any) {
        if (err && err.name === 'InsufficientStockError') {
          throw new BadRequestException({
            message: err.message,
            missing: err.missing,
          });
        }
        throw err;
      }
    }

    const saved = await this.orderRepo.save(order);
    if (dto.status === 'out_for_delivery') await this.whatsApp.onOrderOutForDelivery(saved);
    if (dto.status === 'delivered') await this.whatsApp.onOrderDelivered(saved);
    return saved;
  }

  async assignDeliveryPartner(id: string, user: any, dto: AssignDeliveryDto) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.STAFF) {
      throw new ForbiddenException('Only staff/admin can assign delivery partner');
    }
    const order = await this.findOne(id, user);
    const partner = await this.userRepo.findOne({ where: { id: dto.deliveryPartnerId, role: UserRole.DELIVERY_PARTNER } });
    if (!partner) throw new NotFoundException('Delivery partner not found');
    order.deliveryPartnerId = partner.id;
    return this.orderRepo.save(order);
  }
}
