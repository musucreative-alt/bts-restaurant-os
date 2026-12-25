import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, LessThanOrEqual, IsNull } from 'typeorm';
import { Recipe } from '../entities/recipe.entity';
import { RecipeIngredient } from '../entities/recipe-ingredient.entity';
import { Ingredient } from '../entities/ingredient.entity';
import { RecipeCostSnapshot } from '../entities/recipe-cost-snapshot.entity';
import { IngredientPriceLog } from '../entities/ingredient-price-log.entity';
import { ConsumptionRecord } from '../entities/consumption-record.entity';

export class CreateRecipeDto {
  branchId?: string | null;
  menuItemId: string;
  menuItemCode?: string | null;
  name: string;
  portionSize?: number;
  portionUnit?: string;
  sellingPrice?: number | null;
  instructions?: string | null;
}

export class AddRecipeIngredientDto {
  recipeId: string;
  ingredientId: string;
  quantityPerPortion: number;
  unit?: string | null;
  notes?: string | null;
}

export class ComputeRecipeCostDto {
  recipeId: string;
  sellingPrice?: number | null;
}

export class TrackPriceChangeDto {
  ingredientId: string;
  oldUnitCost: number;
  newUnitCost: number;
  sourceType?: string | null; // 'receipt' | 'po' | 'invoice' | 'adjustment' | 'manual'
  sourceId?: string | null;
  supplierId?: string | null;
}

export class EstimateGrossProfitDto {
  menuItemId: string;
  branchId: string | null;
  quantity?: number;
}

export class RecordConsumptionDto {
  orderId: string;
  orderItemId?: string | null;
  branchId: string;
  menuItemId: string;
  menuItemCode?: string | null;
  quantitySold: number;
  // ingredientId -> actual quantity consumed; defaults to theoretical when omitted
  actualQuantities?: { [ingredientId: string]: number };
}

export class ActualVsTheoreticalFilter {
  branchId?: string;
  startDate?: string;
  endDate?: string;
}

@Injectable()
export class RecipesService {
  constructor(
    @InjectRepository(Recipe) private readonly recipeRepo: Repository<Recipe>,
    @InjectRepository(RecipeIngredient)
    private readonly recipeIngredientRepo: Repository<RecipeIngredient>,
    @InjectRepository(Ingredient) private readonly ingredientRepo: Repository<Ingredient>,
    @InjectRepository(RecipeCostSnapshot)
    private readonly snapshotRepo: Repository<RecipeCostSnapshot>,
    @InjectRepository(IngredientPriceLog)
    private readonly priceLogRepo: Repository<IngredientPriceLog>,
    @InjectRepository(ConsumptionRecord)
    private readonly consumptionRepo: Repository<ConsumptionRecord>,
  ) {}

  private money(v: number): number {
    return Math.round((v + Number.EPSILON) * 100) / 100;
  }

  async createRecipe(dto: CreateRecipeDto): Promise<Recipe> {
    const where: any = { menuItemId: dto.menuItemId };
    where.branchId = dto.branchId ?? IsNull();
    const existing = await this.recipeRepo.findOne({ where });
    if (existing) throw new BadRequestException('Recipe already exists for this menu item at this branch');
    const recipe = this.recipeRepo.create({
      branchId: dto.branchId ?? null,
      menuItemId: dto.menuItemId,
      menuItemCode: dto.menuItemCode ?? null,
      name: dto.name,
      portionSize: dto.portionSize ?? 1,
      portionUnit: dto.portionUnit ?? 'pc',
      sellingPrice: dto.sellingPrice ?? null,
      instructions: dto.instructions ?? null,
      isActive: true,
    });
    return this.recipeRepo.save(recipe);
  }

  listRecipes(branchId?: string, menuItemId?: string): Promise<Recipe[]> {
    const where: any = { isActive: true };
    if (menuItemId) where.menuItemId = menuItemId;
    if (branchId) where.branchId = branchId;
    return this.recipeRepo.find({ where, order: { name: 'ASC' } });
  }

  async findRecipesForMenuItem(branchId: string | null, menuItemId: string): Promise<Recipe[]> {
    const branchWhere: any = { menuItemId, isActive: true };
    branchWhere.branchId = branchId ?? IsNull();
    const branchRecipe = await this.recipeRepo.findOne({ where: branchWhere });
    const globalRecipe = await this.recipeRepo.findOne({
      where: { branchId: IsNull(), menuItemId, isActive: true },
    });
    return [branchRecipe, globalRecipe].filter(Boolean) as Recipe[];
  }

  async addRecipeIngredient(dto: AddRecipeIngredientDto): Promise<RecipeIngredient> {
    const recipe = await this.recipeRepo.findOne({ where: { id: dto.recipeId } });
    if (!recipe) throw new NotFoundException('Recipe not found');
    const ingredient = await this.ingredientRepo.findOne({ where: { id: dto.ingredientId } });
    if (!ingredient) throw new NotFoundException('Ingredient not found');
    const existing = await this.recipeIngredientRepo.findOne({
      where: { recipe: { id: dto.recipeId }, ingredient: { id: dto.ingredientId } },
    });
    if (existing) throw new BadRequestException('Ingredient already in recipe');
    const ri = this.recipeIngredientRepo.create({
      recipe: { id: dto.recipeId } as Recipe,
      ingredient: { id: dto.ingredientId } as Ingredient,
      quantityPerPortion: Number(dto.quantityPerPortion),
      unit: dto.unit ?? null,
      notes: dto.notes ?? null,
    });
    return this.recipeIngredientRepo.save(ri);
  }

  async computeRecipeCost(dto: ComputeRecipeCostDto): Promise<{
    snapshot: RecipeCostSnapshot;
    lines: { ingredientId: string; ingredientName: string; sku: string; quantityPerPortion: number; unit: string; unitCost: number; cost: number }[];
  }> {
    const recipe = await this.recipeRepo.findOne({ where: { id: dto.recipeId } });
    if (!recipe) throw new NotFoundException('Recipe not found');
    const ingredients = await this.recipeIngredientRepo.find({
      where: { recipe: { id: recipe.id } },
      relations: ['ingredient'],
    });
    if (ingredients.length === 0) throw new BadRequestException('Recipe has no ingredients');

    const sellingPrice = dto.sellingPrice ?? recipe.sellingPrice ?? null;
    let totalPortion = 0;
    const out: any[] = [];
    for (const ri of ingredients) {
      const ing = ri.ingredient;
      const unitCost = Number(ing.currentUnitCost);
      const cost = Number(ri.quantityPerPortion) * unitCost;
      totalPortion += cost;
      out.push({
        ingredientId: ing.id,
        ingredientName: ing.name,
        sku: ing.sku,
        quantityPerPortion: Number(ri.quantityPerPortion),
        unit: ri.unit ?? ing.unit,
        unitCost,
        cost,
      });
    }

    const totalRecipeCost = this.money(totalPortion * Number(recipe.portionSize));
    const ingredientCostPerPortion = this.money(totalPortion);
    const foodCostPct = sellingPrice ? this.money((totalRecipeCost / Number(sellingPrice)) * 100) : null;
    const grossProfit = sellingPrice ? this.money(Number(sellingPrice) - totalRecipeCost) : null;
    const grossProfitPct = sellingPrice ? this.money((Number(grossProfit) / Number(sellingPrice)) * 100) : null;

    const snapshot = this.snapshotRepo.create({
      recipe: recipe,
      recipeId: recipe.id,
      ingredientCostPerPortion,
      totalRecipeCost,
      sellingPrice: sellingPrice ?? null,
      foodCostPct,
      grossProfit,
      grossProfitPct,
    });
    const saved = await this.snapshotRepo.save(snapshot);
    return { snapshot: saved, lines: out };
  }

  async trackPriceChange(dto: TrackPriceChangeDto): Promise<IngredientPriceLog> {
    const ingredient = await this.ingredientRepo.findOne({ where: { id: dto.ingredientId } });
    if (!ingredient) throw new NotFoundException('Ingredient not found');
    const log = this.priceLogRepo.create({
      ingredient: ingredient,
      ingredientId: ingredient.id,
      supplierId: dto.supplierId ?? null,
      oldUnitCost: Number(dto.oldUnitCost),
      newUnitCost: Number(dto.newUnitCost),
      sourceType: dto.sourceType ?? 'manual',
      sourceId: dto.sourceId ?? null,
    });
    const saved = await this.priceLogRepo.save(log);
    return saved;
  }

  async estimateGrossProfit(dto: EstimateGrossProfitDto): Promise<any> {
    const recipes = await this.findRecipesForMenuItem(dto.branchId, dto.menuItemId);
    if (!recipes.length) return null;
    const recipe = recipes[0];
    const { snapshot } = await this.computeRecipeCost({ recipeId: recipe.id, sellingPrice: recipe.sellingPrice ?? undefined });
    const quantity = Number(dto.quantity ?? 1);
    const gp = Number(snapshot.grossProfit ?? 0);
    return {
      menuItemId: dto.menuItemId,
      branchId: dto.branchId,
      quantity,
      grossProfitPerPortion: gp,
      totalGrossProfit: this.money(gp * quantity),
      foodCostPct: snapshot.foodCostPct,
      totalRecipeCost: snapshot.totalRecipeCost,
    };
  }

  async recordConsumption(dto: RecordConsumptionDto): Promise<ConsumptionRecord[]> {
    const recipe = await this.recipeRepo.findOne({ where: { id: dto.menuItemId } });
    if (!recipe) throw new NotFoundException('Recipe not found');
    const ingredients = await this.recipeIngredientRepo.find({ where: { recipe: { id: recipe.id } } });
    const records: ConsumptionRecord[] = [];
    for (const ri of ingredients) {
      const theoretical = Number(ri.quantityPerPortion) * Number(dto.quantitySold);
      const actualMap = dto.actualQuantities ?? {};
      const actual = Number(actualMap[ri.ingredient.id] ?? theoretical);
      records.push(
        this.consumptionRepo.create({
          orderId: dto.orderId,
          orderItemId: dto.orderItemId ?? null,
          branchId: dto.branchId,
          menuItemId: dto.menuItemId,
          menuItemCode: dto.menuItemCode ?? null,
          quantitySold: Number(dto.quantitySold),
          ingredient: ri.ingredient,
          ingredientId: ri.ingredient.id,
          theoreticalQuantity: theoretical,
          actualQuantity: actual,
          variance: actual - theoretical,
        }),
      );
    }
    return this.consumptionRepo.save(records);
  }

  async actualVsTheoretical(filter: ActualVsTheoreticalFilter): Promise<any[]> {
    const where: any = {};
    if (filter.branchId) where.branchId = filter.branchId;
    if (filter.startDate) where.recordedAt = MoreThanOrEqual(new Date(filter.startDate));
    if (filter.endDate) {
      where.recordedAt = {
        ...(where.recordedAt as any),
        LessThanOrEqual: new Date(filter.endDate),
      };
    }
    const records = await this.consumptionRepo.find({ where, relations: ['ingredient'] });
    const map: Record<string, any> = {};
    for (const rec of records) {
      const entry = map[rec.ingredientId] ?? {
        ingredientId: rec.ingredientId,
        ingredientName: rec.ingredient.name,
        sku: rec.ingredient.sku,
        unit: rec.ingredient.unit,
        theoretical: 0,
        actual: 0,
        variance: 0,
      };
      entry.theoretical += Number(rec.theoreticalQuantity);
      entry.actual += Number(rec.actualQuantity);
      entry.variance += Number(rec.variance);
      map[rec.ingredientId] = entry;
    }
    return Object.values(map);
  }
}
