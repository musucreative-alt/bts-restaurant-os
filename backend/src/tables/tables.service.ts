import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Table } from './entities/table.entity';
import { FloorPlan } from './entities/floor-plan.entity';
import { Waiter } from './entities/waiter.entity';
import { Reservation } from './entities/reservation.entity';
import { Order } from '../pos/entities/order.entity';
import { TableStatus } from '../common/enums/table-status.enum';
import {
  CreateTableDto,
  UpdateTableDto,
  AssignWaiterDto,
  MergeTablesDto,
  SplitTableDto,
  TransferOrderDto,
  CreateReservationDto,
} from './dtos/table.dto';

@Injectable()
export class TablesService {
  constructor(
    @InjectRepository(Table) private tables: Repository<Table>,
    @InjectRepository(FloorPlan) private floorPlans: Repository<FloorPlan>,
    @InjectRepository(Waiter) private waiters: Repository<Waiter>,
    @InjectRepository(Reservation) private reservations: Repository<Reservation>,
    @InjectRepository(Order) private orders: Repository<Order>,
  ) {}

  async getFloorPlan(planId?: string) {
    const where: any = {};
    if (planId) where.id = planId;
    else where.active = true;
    const plans = await this.floorPlans.find({ where, order: { createdAt: 'DESC' } });
    const plan = plans[0];
    if (!plan) {
      return null;
    }
    const tables = await this.tables.find({ where: { floorPlanId: plan.id } });
    return {
      ...plan,
      data: typeof plan.data === 'string' ? JSON.parse(plan.data) : plan.data,
      tables,
    };
  }

  async listTables(filters?: { status?: string; floorPlanId?: string; waiterId?: string }) {
    const where: any = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.floorPlanId) where.floorPlanId = filters.floorPlanId;
    if (filters?.waiterId) where.waiterId = filters.waiterId;
    return this.tables.find({ where, order: { number: 'ASC' } });
  }

  async createTable(dto: CreateTableDto) {
    const exists = await this.tables.findOne({ where: { number: dto.number } });
    if (exists) {
      throw new BadRequestException('Table number already exists');
    }
    const table = this.tables.create({
      id: randomUUID(),
      number: dto.number,
      name: dto.name ?? null,
      status: dto.status ?? TableStatus.AVAILABLE,
      capacity: dto.capacity ?? 4,
      floorPlanId: dto.floorPlanId ?? null,
      positionX: dto.positionX ?? 0,
      positionY: dto.positionY ?? 0,
      waiterId: dto.waiterId ?? null,
    });
    return this.tables.save(table);
  }

  async updateTable(id: string, dto: UpdateTableDto) {
    const table = await this.tables.findOne({ where: { id } });
    if (!table) {
      throw new NotFoundException('Table not found');
    }
    Object.assign(table, dto);
    return this.tables.save(table);
  }

  async setTableStatus(tableId: string, status: TableStatus) {
    const table = await this.tables.findOne({ where: { id: tableId } });
    if (!table) {
      throw new NotFoundException('Table not found');
    }
    table.status = status;
    if (status === TableStatus.AVAILABLE || status === TableStatus.CLEANING) {
      table.currentOrderId = null;
      table.waiterId = null;
    }
    if (status === TableStatus.AVAILABLE) {
      table.reservedUntil = null;
    }
    return this.tables.save(table);
  }

  async assignWaiter(tableId: string, dto: AssignWaiterDto) {
    const table = await this.tables.findOne({ where: { id: tableId } });
    if (!table) {
      throw new NotFoundException('Table not found');
    }
    const waiter = await this.waiters.findOne({ where: { id: dto.waiterId } });
    if (!waiter) {
      throw new NotFoundException('Waiter not found');
    }
    table.waiterId = dto.waiterId;
    return this.tables.save(table);
  }

  async mergeTables(dto: MergeTablesDto) {
    const target = await this.tables.findOne({ where: { id: dto.targetTableId } });
    if (!target) {
      throw new NotFoundException('Target table not found');
    }
    const sourceOrders: Order[] = [];
    for (const sourceId of dto.sourceTableIds) {
      const source = await this.tables.findOne({ where: { id: sourceId } });
      if (!source) {
        throw new NotFoundException(`Source table ${sourceId} not found`);
      }
      if (source.currentOrderId) {
        const order = await this.orders.findOne({ where: { id: source.currentOrderId } });
        if (order) {
          order.tableId = dto.targetTableId;
          await this.orders.save(order);
          sourceOrders.push(order);
        }
      }
      source.status = TableStatus.CLEANING;
      source.currentOrderId = null;
      source.waiterId = null;
      await this.tables.save(source);
    }
    target.status = TableStatus.OCCUPIED;
    const primary = sourceOrders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
    if (primary) {
      target.currentOrderId = primary.id;
    }
    await this.tables.save(target);
    return { target, mergedOrders: sourceOrders };
  }

  async splitTable(dto: SplitTableDto) {
    const table = await this.tables.findOne({ where: { id: dto.tableId } });
    if (!table) {
      throw new NotFoundException('Table not found');
    }
    if (dto.clearOrder) {
      table.currentOrderId = null;
      table.waiterId = null;
    }
    table.status = TableStatus.AVAILABLE;
    table.reservedUntil = null;
    return this.tables.save(table);
  }

  async transferOrder(dto: TransferOrderDto) {
    const order = await this.orders.findOne({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    const target = await this.tables.findOne({ where: { id: dto.targetTableId } });
    if (!target) {
      throw new NotFoundException('Target table not found');
    }
    if (target.status !== TableStatus.AVAILABLE && target.status !== TableStatus.RESERVED) {
      throw new BadRequestException('Target table is not available');
    }
    const sourceTableId = order.tableId;
    order.tableId = dto.targetTableId;
    await this.orders.save(order);
    if (sourceTableId) {
      const source = await this.tables.findOne({ where: { id: sourceTableId } });
      if (source && source.currentOrderId === dto.orderId) {
        source.status = TableStatus.AVAILABLE;
        source.currentOrderId = null;
        await this.tables.save(source);
      }
    }
    target.status = TableStatus.OCCUPIED;
    target.currentOrderId = dto.orderId;
    await this.tables.save(target);
    return {
      order: await this.orders.findOne({ where: { id: dto.orderId } }),
      target,
    };
  }

  async createReservation(dto: CreateReservationDto) {
    const table = await this.tables.findOne({ where: { id: dto.tableId } });
    if (!table) {
      throw new NotFoundException('Table not found');
    }
    const reservation = this.reservations.create({
      id: randomUUID(),
      tableId: dto.tableId,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone ?? null,
      partySize: dto.partySize,
      reservationAt: new Date(dto.reservationAt),
      status: 'confirmed',
    });
    await this.reservations.save(reservation);
    table.status = TableStatus.RESERVED;
    table.reservedUntil = new Date(dto.reservationAt);
    await this.tables.save(table);
    return reservation;
  }

  async seatReservation(reservationId: string) {
    const reservation = await this.reservations.findOne({ where: { id: reservationId } });
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }
    reservation.status = 'seated';
    await this.reservations.save(reservation);
    const table = await this.tables.findOne({ where: { id: reservation.tableId } });
    if (table) {
      table.status = TableStatus.OCCUPIED;
      table.reservedUntil = null;
      await this.tables.save(table);
    }
    return reservation;
  }

  async cancelReservation(reservationId: string) {
    const reservation = await this.reservations.findOne({ where: { id: reservationId } });
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }
    reservation.status = 'cancelled';
    await this.reservations.save(reservation);
    const table = await this.tables.findOne({ where: { id: reservation.tableId } });
    if (table && table.status === TableStatus.RESERVED) {
      table.status = TableStatus.AVAILABLE;
      table.reservedUntil = null;
      await this.tables.save(table);
    }
    return reservation;
  }
}
