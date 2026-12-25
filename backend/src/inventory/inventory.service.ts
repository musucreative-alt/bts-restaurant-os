import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource, In, IsNull } from 'typeorm';
import {
  Ingredient,
  IngredientUnit,
} from '../entities/ingredient.entity';
import { StockBatch } from '../entities/stock-batch.entity';
import { StockMovement, StockMovementType } from '../entities/stock-movement.entity';
import { StockAdjustment } from '../entities/stock-adjustment.entity';
import { StockTransfer, StockTransferStatus } from '../entities/stock-transfer.entity';
import { WastageSpoilage, WastageReason } from '../entities/wastage-spoilage.entity';
import { PhysicalStockVerification } from '../entities/physical-stock-verification.entity';
import { LowStockNotification } from '../entities/low-stock-notification.entity';
import { Recipe } from '../entities/recipe.entity';
import { RecipeIngredient } from '../entities/recipe-ingredient.entity';
import { ConsumptionRecord } from '../entities/consumption-record.entity';
import { IngredientPriceLog } from '../entities/ingredient-price-log.entity';

export class InsufficientStockError extends Error {
  missing: { ingredientId: string; ingredientName: string; required: number; available: number }[];
  constructor(message: string, missing: InsufficientStockError['missing'] = []) {
    super(message);
    this.name = 'InsufficientStockError';
    this.missing = missing;
  }
}

export class ReceiveStockDto {
  branchId: string;
  ingredientId: string;
  batchNo: string;
  expiryDate?: string;
  quantity: number;
  unitCost: number;
  purchaseOrderLineId?: string;
}

export class AdjustStockDto {
  branchId: string;
  ingredientId: string;
  batchId?: string;
  quantityDelta: number;
  reason: 'count_correction' | 'damage' | 'donation' | 'other';
  notes?: string;
}

export class TransferStockDto {
  fromBranchId: string;
  toBranchId: string;
  ingredientId: string;
  batchId?: string;
  quantity: number;
  requestedBy?: string;
  approvedBy?: string;
}

export class WastageDto {
  branchId: string;
  ingredientId: string;
  batchId?: string;
  quantity: number;
  reason: WastageReason;
  isExpiryRelated?: boolean;
  notes?: string;
}

export class VerifyStockDto {
  branchId: string;
  ingredientId: string;
  batchId?: string;
  countedQuantity: number;
  verifiedBy?: string;
  notes?: string;
}

export class OrderItemForDeduction {
  menuItemId: string;
  menuItemCode?: string;
  quantity: number;
}

export class OrderForDeduction {
  id: string;
  orderNumber: string;
  branchId: string;
  items: OrderItemForDeduction[];
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Ingredient)
    private readonly ingredientRepo: Repository<Ingredient>,
    @InjectRepository(StockBatch)
    private readonly batchRepo: Repository<StockBatch>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(StockAdjustment)
    private readonly adjustmentRepo: Repository<StockAdjustment>,
    @InjectRepository(StockTransfer)
    private readonly transferRepo: Repository<StockTransfer>,
    @InjectRepository(WastageSpoilage)
    private readonly wastageRepo: Repository<WastageSpoilage>,
    @InjectRepository(PhysicalStockVerification)
    private readonly verificationRepo: Repository<PhysicalStockVerification>,
    @InjectRepository(LowStockNotification)
    private readonly lowStockRepo: Repository<LowStockNotification>,
    @InjectRepository(Recipe)
    private readonly recipeRepo: Repository<Recipe>,
    @InjectRepository(RecipeIngredient)
    private readonly recipeIngredientRepo: Repository<RecipeIngredient>,
    @InjectRepository(ConsumptionRecord)
    private readonly consumptionRepo: Repository<ConsumptionRecord>,
    @InjectRepository(IngredientPriceLog)
    private readonly priceLogRepo: Repository<IngredientPriceLog>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  private money(v: number): number {
    return Math.round((v + Number.EPSILON) * 10000) / 10000;
  }

  async currentStock(branchId: string, ingredientId: string, batchNo?: string): Promise<number> {
    const where: any = { ingredientId, isActive: true };
    if (batchNo) where.batchNo = batchNo;
    const batches = await this.batchRepo.find({ where });
    return batches.reduce((sum, b) => sum + Number(b.quantityRemaining), 0);
  }

  async findBranchIngredient(branchId: string, ingredientId: string): Promise<Ingredient> {
    const ing = await this.ingredientRepo.findOne({ where: { id: ingredientId, branchId } });
    if (!ing) throw new NotFoundException('Ingredient not found at this branch');
    return ing;
  }

  async receiveStock(dto: ReceiveStockDto): Promise<StockBatch> {
    const ingredient = await this.findBranchIngredient(dto.branchId, dto.ingredientId);
    const qty = Number(dto.quantity);
    const unitCost = Number(dto.unitCost);
    if (qty <= 0) throw new BadRequestException('Quantity must be positive');

    const batch = this.batchRepo.create({
      ingredient: ingredient,
      ingredientId: ingredient.id,
      batchNo: dto.batchNo,
      expiryDate: dto.expiryDate ?? null,
      quantityReceived: qty,
      quantityRemaining: qty,
      unitCost,
      purchaseOrderLineId: dto.purchaseOrderLineId ?? null,
    });
    await this.batchRepo.save(batch);

    await this.movementRepo.save(
      this.movementRepo.create({
        branchId: ingredient.branchId,
        ingredient: ingredient,
        ingredientId: ingredient.id,
        batchId: batch.id,
        type: 'receipt',
        quantity: qty,
        unitCost,
        referenceType: 'purchase_order_line',
        referenceId: dto.purchaseOrderLineId ?? null,
        notes: `Receipt of batch ${dto.batchNo}`,
      }),
    );

    const batches = await this.batchRepo.find({
      where: { ingredientId: ingredient.id, isActive: true },
    });
    const totalQty = batches.reduce((sum, b) => sum + Number(b.quantityRemaining), 0);
    const totalValue = batches.reduce(
      (sum, b) => sum + Number(b.quantityRemaining) * Number(b.unitCost),
      0,
    );
    const prevCost = ingredient.currentUnitCost;
    ingredient.currentUnitCost = totalQty > 0 ? this.money(totalValue / totalQty) : unitCost;
    await this.ingredientRepo.save(ingredient);

    if (prevCost != null && Math.abs(ingredient.currentUnitCost - prevCost) > 1e-9) {
      const log = this.priceLogRepo.create({
        ingredient: ingredient,
        ingredientId: ingredient.id,
        oldUnitCost: prevCost,
        newUnitCost: ingredient.currentUnitCost,
        sourceType: 'receipt',
        sourceId: batch.id,
      });
      await this.priceLogRepo.save(log);
    }
    return batch;
  }

  async adjustStock(dto: AdjustStockDto): Promise<{ before: number; after: number }> {
    const ingredient = await this.findBranchIngredient(dto.branchId, dto.ingredientId);
    const delta = Number(dto.quantityDelta);
    const batch = dto.batchId
      ? await this.batchRepo.findOne({ where: { id: dto.batchId, ingredientId: ingredient.id } })
      : null;
    if (dto.batchId && !batch) throw new NotFoundException('Batch not found');

    const before = await this.currentStock(dto.branchId, dto.ingredientId, dto.batchId ?? undefined);

    await this.adjustmentRepo.save(
      this.adjustmentRepo.create({
        branchId: ingredient.branchId,
        ingredient: ingredient,
        ingredientId: ingredient.id,
        batchId: batch?.id ?? null,
        quantityBefore: before,
        quantityDelta: delta,
        reason: dto.reason,
        notes: dto.notes ?? null,
      }),
    );

    if (batch) {
      const next = Number(batch.quantityRemaining) + delta;
      if (next < 0) throw new BadRequestException('Adjustment would drive batch below zero');
      batch.quantityRemaining = next;
      await this.batchRepo.save(batch);
    } else if (delta < 0) {
      const allocations = await this.allocateBatches(ingredient.id, -delta, 'FIFO');
      for (const alloc of allocations) {
        alloc.batch.quantityRemaining = Number(alloc.batch.quantityRemaining) - alloc.quantity;
        await this.batchRepo.save(alloc.batch);
      }
    } else if (delta > 0) {
      const batches = await this.batchRepo.find({ where: { ingredientId: ingredient.id, isActive: true }, order: { receivedAt: 'ASC' } });
      if (batches.length) {
        batches[0].quantityRemaining = Number(batches[0].quantityRemaining) + delta;
        await this.batchRepo.save(batches[0]);
      }
    }

    await this.movementRepo.save(
      this.movementRepo.create({
        branchId: ingredient.branchId,
        ingredient: ingredient,
        ingredientId: ingredient.id,
        batchId: batch?.id ?? null,
        type: 'adjustment',
        quantity: delta,
        unitCost: batch?.unitCost ?? null,
        referenceType: 'manual',
        referenceId: null,
        notes: dto.notes ?? null,
      }),
    );
    return { before, after: before + delta };
  }

  async allocateBatches(
    ingredientId: string,
    quantity: number,
    method: 'FIFO' | 'FEFO',
  ): Promise<{ batch: StockBatch; quantity: number }[]> {
    const qty = Number(quantity);
    const batches = await this.batchRepo.find({
      where: { ingredientId, isActive: true },
    });
    const today = new Date();
    const eligible = batches.filter(
      (b) =>
        Number(b.quantityRemaining) > 0 &&
        (!b.expiryDate || new Date(b.expiryDate) >= today),
    );
    eligible.sort(
      (a, b) =>
        (method === 'FEFO'
          ? new Date(a.expiryDate ?? '9999-12-31').getTime() -
              new Date(b.expiryDate ?? '9999-12-31').getTime()
          : new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime()) ||
        new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime(),
    );

    let remaining = qty;
    const allocations: { batch: StockBatch; quantity: number }[] = [];
    for (const batch of eligible) {
      const take = Math.min(remaining, Number(batch.quantityRemaining));
      if (take > 0) {
        allocations.push({ batch, quantity: take });
        remaining -= take;
      }
      if (remaining <= 0) break;
    }
    if (remaining > 0) {
      const available = allocations.reduce((s, a) => s + a.quantity, 0);
      throw new InsufficientStockError(
        `Insufficient stock: requested ${qty}, available ${available}, short by ${remaining}`,
        [],
      );
    }
    return allocations;
  }

  async deductForOrder(order: OrderForDeduction): Promise<{
    movements: StockMovement[];
    consumption: ConsumptionRecord[];
  }> {
    const missing: InsufficientStockError['missing'] = [];
    const plan: {
      ingredient: Ingredient;
      required: number;
      allocations: { batch: StockBatch; quantity: number }[];
    }[] = [];

    for (const line of order.items) {
      const recipe = await this.resolveRecipe(order.branchId, line.menuItemId, line.menuItemCode);
      if (!recipe) continue;
      const ingredients = await this.recipeIngredientRepo.find({
        where: { recipe: { id: recipe.id } },
        relations: ['ingredient'],
      });
      for (const ri of ingredients) {
        const required = Number(ri.quantityPerPortion) * Number(line.quantity);
        const existing = plan.find((p) => p.ingredient.id === ri.ingredient.id);
        if (existing) {
          existing.required += required;
        } else {
          const ingredient = await this.ingredientRepo.findOne({
            where: { id: ri.ingredient.id, branchId: order.branchId },
          });
          if (!ingredient) {
            missing.push({
              ingredientId: ri.ingredient.id,
              ingredientName: 'Unknown ingredient',
              required,
              available: 0,
            });
            continue;
          }
          plan.push({ ingredient, required, allocations: [] });
        }
      }
    }

    for (const entry of plan) {
      try {
        entry.allocations = await this.allocateBatches(entry.ingredient.id, entry.required, 'FIFO');
      } catch (err) {
        if (err instanceof InsufficientStockError) {
          const available = entry.allocations.reduce((s, a) => s + a.quantity, 0);
          missing.push({
            ingredientId: entry.ingredient.id,
            ingredientName: entry.ingredient.name,
            required: entry.required,
            available,
          });
        } else {
          throw err;
        }
      }
    }

    if (missing.length) {
      throw new InsufficientStockError(
        `Cannot complete order ${order.orderNumber}: insufficient stock`,
        missing,
      );
    }

    const movements: StockMovement[] = [];
    const consumption: ConsumptionRecord[] = [];

    await this.dataSource.transaction(async (manager) => {
      for (const entry of plan) {
        for (const alloc of entry.allocations) {
          alloc.batch.quantityRemaining = Number(alloc.batch.quantityRemaining) - alloc.quantity;
          await manager.save(alloc.batch);
          movements.push(
            manager.create(StockMovement, {
              branchId: order.branchId,
              ingredient: entry.ingredient,
              ingredientId: entry.ingredient.id,
              batchId: alloc.batch.id,
              type: 'deduction',
              quantity: -alloc.quantity,
              unitCost: alloc.batch.unitCost,
              referenceType: 'order_line',
              referenceId: order.id,
              notes: `Order ${order.orderNumber}`,
            }),
          );
        }

        const theoretical = entry.required;
        const actual = entry.allocations.reduce((s, a) => s + a.quantity, 0);

        for (const line of order.items) {
          consumption.push(
            manager.create(ConsumptionRecord, {
              orderId: order.id,
              orderItemId: null,
              branchId: order.branchId,
              menuItemId: line.menuItemId,
              menuItemCode: line.menuItemCode ?? null,
              quantitySold: line.quantity,
              ingredient: entry.ingredient,
              ingredientId: entry.ingredient.id,
              theoreticalQuantity: theoretical,
              actualQuantity: actual,
              variance: actual - theoretical,
            }),
          );
        }
      }
      await manager.save(movements);
      await manager.save(consumption);
    });

    await this.checkLowStock(order.branchId);
    return { movements, consumption };
  }

  private async resolveRecipe(
    branchId: string,
    menuItemId: string,
    menuItemCode?: string,
  ): Promise<Recipe | null> {
    const where: any = { menuItemId, isActive: true };
    where.branchId = branchId;
    const branchRecipe = await this.recipeRepo.findOne({ where });
    if (branchRecipe) return branchRecipe;
    if (menuItemCode) {
      const byCode = await this.recipeRepo.findOne({
        where: { branchId: IsNull(), menuItemCode, isActive: true },
      });
      if (byCode) return byCode;
    }
    return this.recipeRepo.findOne({
      where: { branchId: IsNull(), menuItemId, isActive: true },
    });
  }

  async checkLowStock(branchId?: string): Promise<LowStockNotification[]> {
    const where: any = { isActive: true };
    if (branchId) where.branchId = branchId;
    const ingredients = await this.ingredientRepo.find({ where });
    const notifications: LowStockNotification[] = [];

    for (const ing of ingredients) {
      const stock = await this.currentStock(ing.branchId, ing.id);
      if (ing.reorderPoint > 0 && stock <= ing.reorderPoint) {
        let notif = await this.lowStockRepo.findOne({
          where: { branchId: ing.branchId, ingredientId: ing.id },
        });
        if (!notif) {
          notif = this.lowStockRepo.create({
            branchId: ing.branchId,
            ingredient: ing,
            ingredientId: ing.id,
            thresholdUsed: ing.reorderPoint,
            isAcknowledged: false,
          });
        } else {
          notif.thresholdUsed = ing.reorderPoint;
          notif.isAcknowledged = false;
        }
        notifications.push(await this.lowStockRepo.save(notif));
      }
    }
    return notifications;
  }
  async recordWastage(dto: WastageDto): Promise<number> {
    const ingredient = await this.findBranchIngredient(dto.branchId, dto.ingredientId);
    const qty = Number(dto.quantity);
    if (qty <= 0) throw new BadRequestException('Quantity must be positive');

    const batch = dto.batchId
      ? await this.batchRepo.findOne({ where: { id: dto.batchId, ingredientId: ingredient.id } })
      : null;
    if (dto.batchId && !batch) throw new NotFoundException('Batch not found');

    const allocations = !batch ? await this.allocateBatches(ingredient.id, qty, 'FIFO') : [{ batch, quantity: qty }];
    const take = allocations[0].quantity;
    if (Number(allocations[0].batch.quantityRemaining) < take) {
      throw new BadRequestException('Not enough stock in batch');
    }

    await this.dataSource.transaction(async (manager) => {
      for (const alloc of allocations) {
        alloc.batch.quantityRemaining = Number(alloc.batch.quantityRemaining) - alloc.quantity;
        await manager.save(alloc.batch);
        await manager.save(
          manager.create(StockMovement, {
            branchId: ingredient.branchId,
            ingredient: ingredient,
            ingredientId: ingredient.id,
            batchId: alloc.batch.id,
            type: 'wastage',
            quantity: -alloc.quantity,
            unitCost: alloc.batch.unitCost,
            referenceType: 'manual',
            referenceId: null,
            notes: dto.notes ?? null,
          }),
        );
      }
      await manager.save(
        manager.create(WastageSpoilage, {
          branchId: ingredient.branchId,
          ingredient: ingredient,
          ingredientId: ingredient.id,
          batchId: allocations[0].batch.id,
          quantity: take,
          reason: dto.reason,
          isExpiryRelated: dto.isExpiryRelated ?? false,
          notes: dto.notes ?? null,
        }),
      );
    });
    return take;
  }

  async transferStock(dto: TransferStockDto): Promise<StockTransfer> {
    if (dto.fromBranchId === dto.toBranchId) {
      throw new BadRequestException('Source and destination branches must differ');
    }
    const ingredient = await this.findBranchIngredient(dto.fromBranchId, dto.ingredientId);
    const destIngredient = await this.ingredientRepo.findOne({
      where: { branchId: dto.toBranchId, sku: ingredient.sku },
    });
    if (!destIngredient) {
      throw new NotFoundException('Matching ingredient not found at destination branch');
    }
    const qty = Number(dto.quantity);
    if (qty <= 0) throw new BadRequestException('Quantity must be positive');

    const batch = dto.batchId
      ? await this.batchRepo.findOne({ where: { id: dto.batchId, ingredientId: ingredient.id } })
      : null;
    if (dto.batchId && !batch) throw new NotFoundException('Batch not found');

    const available = batch
      ? Number(batch.quantityRemaining)
      : await this.currentStock(dto.fromBranchId, ingredient.id);
    if (available < qty) throw new BadRequestException('Not enough stock at source branch');

    const allocations = batch
      ? [{ batch, quantity: qty }]
      : await this.allocateBatches(ingredient.id, qty, 'FIFO');

    await this.dataSource.transaction(async (manager) => {
      for (const alloc of allocations) {
        alloc.batch.quantityRemaining = Number(alloc.batch.quantityRemaining) - alloc.quantity;
        await manager.save(alloc.batch);
        await manager.save(
          manager.create(StockMovement, {
            branchId: dto.fromBranchId,
            ingredient: ingredient,
            ingredientId: ingredient.id,
            batchId: alloc.batch.id,
            type: 'transfer_out',
            quantity: -qty,
            unitCost: alloc.batch.unitCost,
            referenceType: 'transfer',
            referenceId: null,
            notes: `Transfer to ${dto.toBranchId}`,
          }),
        );
      }
      const destBatch = manager.create(StockBatch, {
        ingredient: destIngredient,
        ingredientId: destIngredient.id,
        batchNo: allocations[0].batch.batchNo,
        expiryDate: allocations[0].batch.expiryDate,
        quantityReceived: qty,
        quantityRemaining: qty,
        unitCost: allocations[0].batch.unitCost,
      });
      const savedDestBatch = await manager.save(destBatch);
      await manager.save(
        manager.create(StockMovement, {
          branchId: dto.toBranchId,
          ingredient: destIngredient,
          ingredientId: destIngredient.id,
          batchId: savedDestBatch.id,
          type: 'transfer_in',
          quantity: qty,
          unitCost: allocations[0].batch.unitCost,
          referenceType: 'transfer',
          referenceId: null,
          notes: `Transfer from ${dto.fromBranchId}`,
        }),
      );
      await manager.save(
        manager.create(StockTransfer, {
          fromBranchId: dto.fromBranchId,
          toBranchId: dto.toBranchId,
          ingredient: ingredient,
          ingredientId: ingredient.id,
          batchId: allocations[0].batch.id,
          quantity: qty,
          status: 'completed',
          requestedBy: dto.requestedBy ?? null,
          approvedBy: dto.approvedBy ?? null,
          completedAt: new Date(),
        }),
      );
    });

    return this.transferRepo.findOne({
      where: { ingredientId: ingredient.id, fromBranchId: dto.fromBranchId, toBranchId: dto.toBranchId },
      order: { createdAt: 'DESC' },
    }) as Promise<StockTransfer>;
  }

  async verifyStock(dto: VerifyStockDto): Promise<PhysicalStockVerification> {
    const ingredient = await this.findBranchIngredient(dto.branchId, dto.ingredientId);
    const counted = Number(dto.countedQuantity);
    const batch = dto.batchId
      ? await this.batchRepo.findOne({ where: { id: dto.batchId, ingredientId: ingredient.id } })
      : null;
    const system = batch ? Number(batch.quantityRemaining) : await this.currentStock(dto.branchId, ingredient.id);
    const variance = counted - system;

    const verification = this.verificationRepo.create({
      branchId: ingredient.branchId,
      ingredient: ingredient,
      ingredientId: ingredient.id,
      batchId: batch?.id ?? null,
      countedQuantity: counted,
      systemQuantity: system,
      variance,
      verifiedBy: dto.verifiedBy ?? null,
      notes: dto.notes ?? null,
    });
    const saved = await this.verificationRepo.save(verification);

    if (variance !== 0) {
      if (batch) {
        batch.quantityRemaining = Number(batch.quantityRemaining) + variance;
        if (batch.quantityRemaining < 0) batch.quantityRemaining = 0;
        await this.batchRepo.save(batch);
        await this.movementRepo.save(
          this.movementRepo.create({
            branchId: ingredient.branchId,
            ingredient: ingredient,
            ingredientId: ingredient.id,
            batchId: batch.id,
            type: 'verification',
            quantity: variance,
            unitCost: batch.unitCost,
            referenceType: 'verification',
            referenceId: saved.id,
            notes: `Physical verification variance (${dto.notes ?? 'no notes'})`,
          }),
        );
      } else {
        const batches = await this.batchRepo.find({ where: { ingredientId: ingredient.id, isActive: true }, order: { receivedAt: 'ASC' } });
        if (variance < 0) {
          const allocations = await this.allocateBatches(ingredient.id, -variance, 'FIFO');
          for (const alloc of allocations) {
            alloc.batch.quantityRemaining = Number(alloc.batch.quantityRemaining) - alloc.quantity;
            await this.batchRepo.save(alloc.batch);
          }
        } else if (batches.length) {
          batches[0].quantityRemaining = Number(batches[0].quantityRemaining) + variance;
          await this.batchRepo.save(batches[0]);
        }
      }
    }
    return saved;
  }
}
