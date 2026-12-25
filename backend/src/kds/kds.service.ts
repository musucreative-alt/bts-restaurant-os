import {
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { KitchenStation } from './entities/kitchen-station.entity';
import { KdsTicketItem } from './entities/kds-ticket-item.entity';
import { KdsNotification } from './entities/kds-notification.entity';
import { ALL_KITCHEN_STATIONS } from '../common/enums/kitchen-station.enum';
import { KdsItemStatus } from '../common/enums/kds-item-status.enum';
import { UpdateKdsItemStatusDto, StartKdsItemDto, KdsQueueDto, NotifyWaiterDto } from './dtos/kds.dto';

interface TicketItemInput {
  orderId: string;
  orderItemId: string;
  station: string;
  priority: number;
}
@Injectable()
export class KdsService implements OnModuleInit {
  constructor(
    @InjectRepository(KitchenStation)
    private stations: Repository<KitchenStation>,
    @InjectRepository(KdsTicketItem)
    private tickets: Repository<KdsTicketItem>,
    @InjectRepository(KdsNotification)
    private notifications: Repository<KdsNotification>,
  ) {}

  async onModuleInit() {
    await this.ensureDefaultStations();
  }

  private async ensureDefaultStations() {
    const count = await this.stations.count();
    if (count > 0) {
      return;
    }
    const entities = ALL_KITCHEN_STATIONS.map((code, i) => ({
      id: randomUUID(),
      code,
      name: code.charAt(0).toUpperCase() + code.slice(1),
      active: true,
      displayOrder: i,
    }));
    await this.stations.save(entities);
  }

  async createTicketItems(
    orderId: string,
    items: { productId: string; name: string; orderItemId?: string; kitchenStation?: string; priority?: number }[],
  ) {
    await this.ensureDefaultStations();
    const entities = items.map((item) => {
      const station = item.kitchenStation || 'hot';
      return this.tickets.create({
        id: randomUUID(),
        orderId,
        orderItemId: item.orderItemId ?? randomUUID(),
        station,
        status: KdsItemStatus.PENDING,
        priority: item.priority ?? 0,
        estimatedMinutes: station === 'grill' ? 20 : 15,
      });
    });
    return this.tickets.save(entities);
  }

  async getQueue(dto: KdsQueueDto) {
    const where: any = {};
    if (dto.station) where.station = dto.station;
    if (dto.status) where.status = dto.status;
    const tickets = await this.tickets.find({
      where,
      order: { priority: 'DESC', createdAt: 'ASC' },
    });
    const stations = await this.stations.find({
      where: { active: true },
      order: { displayOrder: 'ASC' },
    });
    const byStation = stations.map((s) => ({
      station: s.code,
      name: s.name,
      items: tickets.filter((t) => t.station === s.code),
    }));
    return {
      byStation,
      totalPending: tickets.filter((t) => t.status === KdsItemStatus.PENDING).length,
      totalTickets: tickets.length,
    };
  }

  async updateItemStatus(dto: UpdateKdsItemStatusDto) {
    const ticket = await this.tickets.findOne({ where: { id: dto.id } });
    if (!ticket) {
      throw new NotFoundException('KDS ticket item not found');
    }
    ticket.status = dto.status;
    if (dto.status === KdsItemStatus.PREPARING) {
      ticket.startedAt = new Date();
      ticket.delayedReason = null;
    }
    if (dto.status === KdsItemStatus.READY) {
      ticket.readyAt = new Date();
      ticket.notifiedWaiterAt = null;
    }
    if (dto.status === KdsItemStatus.REJECTED) {
      ticket.rejectedAt = new Date();
      ticket.rejectedReason = dto.reason ?? null;
    }
    if (dto.status === KdsItemStatus.DELAYED) {
      ticket.delayedReason = dto.reason ?? null;
    }
    await this.tickets.save(ticket);
    if (dto.status === KdsItemStatus.READY) {
      await this.notifyWaiter({ id: dto.id });
    } else if (dto.status === KdsItemStatus.DELAYED || dto.status === KdsItemStatus.REJECTED) {
      await this.notifications.save({
        id: randomUUID(),
        orderId: ticket.orderId,
        station: ticket.station,
        type: dto.status === KdsItemStatus.DELAYED ? 'delayed' : 'rejected',
        message: dto.reason
          ? `Order ${ticket.orderId} ${dto.status}: ${dto.reason}`
          : `Order ${ticket.orderId} marked ${dto.status}`,
        acknowledged: false,
      });
    }
    return ticket;
  }

  async startItem(dto: StartKdsItemDto) {
    return this.updateItemStatus({ id: dto.id, status: KdsItemStatus.PREPARING });
  }

  async getTimers() {
    const preparing = await this.tickets.find({
      where: { status: KdsItemStatus.PREPARING },
    });
    const now = Date.now();
    return preparing.map((t) => ({
      id: t.id,
      orderId: t.orderId,
      orderItemId: t.orderItemId,
      station: t.station,
      startedAt: t.startedAt,
      elapsedSeconds: t.startedAt ? Math.floor((now - t.startedAt.getTime()) / 1000) : 0,
      estimatedSeconds: (t.estimatedMinutes || 0) * 60,
    }));
  }

  async notifyWaiter(dto: NotifyWaiterDto) {
    const ticket = await this.tickets.findOne({ where: { id: dto.id } });
    if (!ticket) {
      throw new NotFoundException('KDS ticket item not found');
    }
    ticket.notifiedWaiterAt = new Date();
    await this.tickets.save(ticket);
    await this.notifications.save({
      id: randomUUID(),
      orderId: ticket.orderId,
      station: ticket.station,
      type: 'ready',
      message: `Order ${ticket.orderId} item ${ticket.orderItemId} is READY at ${ticket.station}`,
      acknowledged: false,
    });
    return { ticket, notified: true };
  }

  async acknowledgeNotification(id: string) {
    const n = await this.notifications.findOne({ where: { id } });
    if (!n) {
      throw new NotFoundException('Notification not found');
    }
    n.acknowledged = true;
    return this.notifications.save(n);
  }
}
