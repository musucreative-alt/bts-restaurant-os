import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  MenuAllergen,
  MenuDietary,
  MenuItemCourse,
  AllergenType,
  DietaryPreference,
} from '../entities/high-end.entities';
import { MenuItem } from '../entities/menuItem.entity';

export class AllergenDto {
  menuItemId: string;
  allergen: AllergenType;
  contains: boolean;
  mayContain: boolean;
}

export class DietaryDto {
  menuItemId: string;
  preference: DietaryPreference;
  suitable: boolean;
}

export class CourseDto {
  menuItemId: string;
  course: 'aperitif' | 'starter' | 'main' | 'dessert' | 'digestif' | 'cheese' | 'salad' | 'soup';
  courseOrder?: number;
  estimatedMinutes?: number;
}

@Injectable()
export class AllergenService {
  constructor(
    @InjectRepository(MenuAllergen)
    private readonly allergenRepo: Repository<MenuAllergen>,
    @InjectRepository(MenuDietary)
    private readonly dietaryRepo: Repository<MenuDietary>,
    @InjectRepository(MenuItemCourse)
    private readonly courseRepo: Repository<MenuItemCourse>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  async setAllergen(dto: AllergenDto) {
    const existing = await this.allergenRepo.findOne({
      where: { menuItemId: dto.menuItemId, allergen: dto.allergen },
    });
    if (existing) {
      existing.contains = dto.contains;
      existing.mayContain = dto.mayContain;
      return this.allergenRepo.save(existing);
    }
    const allergen = this.allergenRepo.create(dto);
    return this.allergenRepo.save(allergen);
  }

  async getAllergensForItem(menuItemId: string) {
    return this.allergenRepo.find({ where: { menuItemId } });
  }

  async setDietary(dto: DietaryDto) {
    const existing = await this.dietaryRepo.findOne({
      where: { menuItemId: dto.menuItemId, preference: dto.preference },
    });
    if (existing) {
      existing.suitable = dto.suitable;
      return this.dietaryRepo.save(existing);
    }
    const dietary = this.dietaryRepo.create(dto);
    return this.dietaryRepo.save(dietary);
  }

  async getDietaryForItem(menuItemId: string) {
    return this.dietaryRepo.find({ where: { menuItemId } });
  }

  async setCourse(dto: CourseDto) {
    const existing = await this.courseRepo.findOne({ where: { menuItemId: dto.menuItemId } });
    if (existing) {
      existing.course = dto.course;
      if (dto.courseOrder) existing.courseOrder = dto.courseOrder;
      if (dto.estimatedMinutes) existing.estimatedMinutes = dto.estimatedMinutes;
      return this.courseRepo.save(existing);
    }
    const course = this.courseRepo.create({
      ...dto,
      courseOrder: dto.courseOrder ?? 1,
      estimatedMinutes: dto.estimatedMinutes ?? 15,
    });
    return this.courseRepo.save(course);
  }

  async getMenuByCourse(branchId: string) {
    const items = await this.menuItemRepo.find({ where: { branchId, isActive: true } });
    const courses = await this.courseRepo.find();
    const byCourse: Record<string, any[]> = {
      aperitif: [], starter: [], main: [], dessert: [], digestif: [], cheese: [], salad: [], soup: [],
    };
    for (const item of items) {
      const course = courses.find(c => c.menuItemId === item.id);
      if (course) {
        byCourse[course.course].push({ ...item, courseOrder: course.courseOrder, estimatedMinutes: course.estimatedMinutes });
      }
    }
    return byCourse;
  }

  async checkAllergens(menuItemIds: string[]) {
    const allergens = await this.allergenRepo.find({ where: { menuItemId: In(menuItemIds) } });
    const result: Record<string, AllergenType[]> = {};
    for (const a of allergens) {
      if (a.contains) {
        if (!result[a.menuItemId]) result[a.menuItemId] = [];
        result[a.menuItemId].push(a.allergen);
      }
    }
    return result;
  }
}
