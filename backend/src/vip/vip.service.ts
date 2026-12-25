import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  VipGuest,
  VipTier,
  TableTurnover,
  TastingMenu,
  TastingMenuItem,
} from '../entities/vip.entities';
import { MenuItem } from '../entities/menuItem.entity';

export class VipGuestDto {
  branchId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  tier?: VipTier;
  favoriteTable?: string;
  favoriteWine?: string;
  favoriteDish?: string;
  dietaryRestrictions?: string;
  allergies?: string;
  birthday?: string;
  anniversary?: string;
  notes?: string;
}

export class TastingMenuDto {
  branchId: string;
  name: string;
  description?: string;
  pricePerPerson: number;
  minCovers: number;
  maxCovers: number;
  estimatedDurationMinutes: number;
  items: { menuItemId: string; course: string; courseOrder: number }[];
}

@Injectable()
export class VipService {
  constructor(
    @InjectRepository(VipGuest)
    private readonly vipRepo: Repository<VipGuest>,
    @InjectRepository(TableTurnover)
    private readonly turnoverRepo: Repository<TableTurnover>,
    @InjectRepository(TastingMenu)
    private readonly tastingMenuRepo: Repository<TastingMenu>,
    @InjectRepository(TastingMenuItem)
    private readonly tastingMenuItemRepo: Repository<TastingMenuItem>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  async create(dto: VipGuestDto) {
    const existing = await this.vipRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new Error('Guest with this email already exists');
    const vip = this.vipRepo.create(dto);
    return this.vipRepo.save(vip);
  }

  async findAll(branchId: string) {
    return this.vipRepo.find({ where: { branchId, isActive: true }, order: { lifetimeSpend: 'DESC' } });
  }

  async findOne(id: string) {
    const vip = await this.vipRepo.findOne({ where: { id } });
    if (!vip) throw new NotFoundException('VIP guest not found');
    return vip;
  }

  async updateSpend(id: string, amount: number) {
    const vip = await this.findOne(id);
    vip.lifetimeSpend += amount;
    vip.visitCount += 1;
    vip.lastVisit = new Date();

    // Auto-upgrade tier based on spend
    if (vip.lifetimeSpend >= 50000) vip.tier = VipTier.BLACK;
    else if (vip.lifetimeSpend >= 25000) vip.tier = VipTier.PLATINUM;
    else if (vip.lifetimeSpend >= 10000) vip.tier = VipTier.GOLD;
    else if (vip.lifetimeSpend >= 3000) vip.tier = VipTier.SILVER;

    return this.vipRepo.save(vip);
  }

  async recordTurnover(branchId: string, tableId: string, covers: number, revenue: number, durationMinutes: number, waiterId?: string) {
    const turnover = this.turnoverRepo.create({
      branchId,
      tableId,
      covers,
      revenue,
      durationMinutes,
      openedAt: new Date(Date.now() - durationMinutes * 60000),
      closedAt: new Date(),
      waiterId: waiterId ?? null,
    });
    return this.turnoverRepo.save(turnover);
  }

  async getTurnoverReport(branchId: string, from?: Date, to?: Date) {
    const where: any = { branchId };
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.$gte = from;
      if (to) where.createdAt.$lte = to;
    }
    return this.turnoverRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async createTastingMenu(dto: TastingMenuDto) {
    const menu = this.tastingMenuRepo.create({
      branchId: dto.branchId,
      name: dto.name,
      description: dto.description,
      pricePerPerson: dto.pricePerPerson,
      minCovers: dto.minCovers,
      maxCovers: dto.maxCovers,
      estimatedDurationMinutes: dto.estimatedDurationMinutes,
    });
    const saved = await this.tastingMenuRepo.save(menu);

    const items = dto.items.map((it, index) =>
      this.tastingMenuItemRepo.create({
        tastingMenuId: saved.id,
        menuItemId: it.menuItemId,
        course: dto.items[index].course as any,
        courseOrder: it.courseOrder,
      }),
    );
    await this.tastingMenuItemRepo.save(items);

    return { ...saved, items };
  }

  async getTastingMenus(branchId: string) {
    return this.tastingMenuRepo.find({
      where: { branchId, isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getVipByTier(branchId: string, tier: VipTier) {
    return this.vipRepo.find({ where: { branchId, tier, isActive: true } });
  }
}
