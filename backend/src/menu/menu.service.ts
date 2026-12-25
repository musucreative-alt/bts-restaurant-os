import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MenuCategory } from '../entities/menuCategory.entity';
import { MenuItem } from '../entities/menuItem.entity';
import { ItemType } from '../entities/menuItem.entity';

export class CreateCategoryDto {
  name: string;
  description?: string;
  sortOrder?: number;
}

export class CreateItemDto {
  categoryId: string;
  name: string;
  description?: string;
  price: number;
  gstRate?: number;
  hsnCode?: string;
  itemType?: 'veg' | 'non_veg';
  imageUrl?: string;
}

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(MenuCategory)
    private readonly categoryRepo: Repository<MenuCategory>,
    @InjectRepository(MenuItem)
    private readonly itemRepo: Repository<MenuItem>,
  ) {}

  findCategories(branchId?: string) {
    const where: any = { isActive: true };
    if (branchId) where.branchId = branchId;
    return this.categoryRepo.find({ where, order: { sortOrder: 'ASC' } });
  }

  async findOneCategory(id: string) {
    const cat = await this.categoryRepo.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  async createCategory(dto: CreateCategoryDto, branchId: string) {
    const cat = this.categoryRepo.create({
      ...dto,
      branchId,
      sortOrder: dto.sortOrder ?? 0,
      isActive: true,
    });
    return this.categoryRepo.save(cat);
  }

  findItems(branchId?: string, categoryId?: string) {
    const where: any = { isActive: true };
    if (branchId) where.branchId = branchId;
    if (categoryId) where.categoryId = categoryId;
    return this.itemRepo.find({
      where,
      order: { sortOrder: 'ASC', name: 'ASC' },
      relations: ['category'],
    });
  }

  async findOneItem(id: string) {
    const item = await this.itemRepo.findOne({ where: { id }, relations: ['category'] });
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }

  async createItem(dto: CreateItemDto, branchId: string) {
    const item = this.itemRepo.create({
      ...dto,
      branchId,
      gstRate: dto.gstRate ?? 5,
      itemType: (dto.itemType ?? 'veg') as ItemType,
      isActive: true,
      sortOrder: 0,
    });
    return this.itemRepo.save(item);
  }
}
