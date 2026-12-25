import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wine, WineType, WineRegion } from '../entities/wine.entity';

export class CreateWineDto {
  branchId: string;
  name: string;
  type: WineType;
  region?: WineRegion;
  vintage?: number;
  producer?: string;
  varietal?: string;
  bottleCost: number;
  bottlePrice: number;
  glassPrice: number;
  bottlesInStock: number;
  reorderPoint: number;
  tastingNotes?: string;
  foodPairing?: string;
  isSommelierPick?: boolean;
}

export class UpdateWineDto {
  name?: string;
  type?: WineType;
  region?: WineRegion;
  vintage?: number;
  producer?: string;
  varietal?: string;
  bottleCost?: number;
  bottlePrice?: number;
  glassPrice?: number;
  bottlesInStock?: number;
  reorderPoint?: number;
  tastingNotes?: string;
  foodPairing?: string;
  isAvailable?: boolean;
  isSommelierPick?: boolean;
}

@Injectable()
export class WineService {
  constructor(
    @InjectRepository(Wine)
    private readonly wineRepo: Repository<Wine>,
  ) {}

  async create(dto: CreateWineDto) {
    const wine = this.wineRepo.create(dto);
    return this.wineRepo.save(wine);
  }

  async findAll(branchId: string) {
    return this.wineRepo.find({ where: { branchId }, order: { type: 'ASC', name: 'ASC' } });
  }

  async findOne(id: string) {
    const wine = await this.wineRepo.findOne({ where: { id } });
    if (!wine) throw new NotFoundException('Wine not found');
    return wine;
  }

  async update(id: string, dto: UpdateWineDto) {
    const wine = await this.findOne(id);
    Object.assign(wine, dto);
    return this.wineRepo.save(wine);
  }

  async remove(id: string) {
    const wine = await this.findOne(id);
    return this.wineRepo.remove(wine);
  }

  async adjustStock(id: string, quantityChange: number) {
    const wine = await this.findOne(id);
    wine.bottlesInStock = Math.max(0, wine.bottlesInStock + quantityChange);
    return this.wineRepo.save(wine);
  }

  async getSommelierPicks(branchId: string) {
    return this.wineRepo.find({ where: { branchId, isSommelierPick: true, isAvailable: true } });
  }

  async getLowStock(branchId: string) {
    return this.wineRepo.find({ where: { branchId, isAvailable: true } }).then(wines =>
      wines.filter(w => w.bottlesInStock <= w.reorderPoint),
    );
  }

  async pairWineWithDish(branchId: string, dishType: string) {
    // Simple pairing logic - in production this would be more sophisticated
    const pairingMap: Record<string, WineType[]> = {
      beef: [WineType.RED],
      lamb: [WineType.RED],
      poultry: [WineType.RED, WineType.WHITE],
      fish: [WineType.WHITE],
      seafood: [WineType.WHITE, WineType.SPARKLING],
      pasta: [WineType.RED, WineType.WHITE],
      dessert: [WineType.DESSERT, WineType.SPARKLING],
      cheese: [WineType.RED, WineType.WHITE],
    };
    const types = pairingMap[dishType.toLowerCase()] || Object.values(WineType);
    return this.wineRepo.find({
      where: { branchId, isAvailable: true, type: types as any },
      order: { isSommelierPick: 'DESC', bottlePrice: 'ASC' },
    });
  }
}
