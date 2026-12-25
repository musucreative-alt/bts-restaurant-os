import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeliveryZone } from '../entities/deliveryZone.entity';
import { Order } from '../entities/order.entity';

@Injectable()
export class DeliveryService {
  constructor(
    @InjectRepository(DeliveryZone)
    private readonly zoneRepo: Repository<DeliveryZone>,
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
  ) {}

  async listZones(branchId?: string) {
    const where: Record<string, any> = { isActive: true };
    if (branchId) where.branchId = branchId;
    return this.zoneRepo.find({ where, order: { name: 'ASC' } });
  }

  async createZone(dto: any) {
    const zone = this.zoneRepo.create({
      branchId: dto.branchId,
      name: dto.name,
      minOrder: Number(dto.minOrder ?? 0),
      deliveryCharge: Number(dto.deliveryCharge ?? 0),
      estimatedMinutes: dto.estimatedMinutes ?? null,
      isActive: true,
    });
    return this.zoneRepo.save(zone);
  }

  async myDeliveries(user: any) {
    const where: Record<string, any> = {};
    if (user?.role === 'delivery_staff') {
      where.deliveryPartnerId = user.id;
    }
    return this.orderRepo.find({ where, order: { createdAt: 'DESC' } });
  }
}
