import 'reflect-metadata';
import { DataSource, EntityTarget, ObjectLiteral, Repository } from 'typeorm';
const sqlite3 = require('sqlite3');
import { Branch } from '../entities/branch.entity';
import { Cart } from '../entities/cart.entity';
import { CartItem } from '../entities/cartItem.entity';
import { ConsumptionRecord } from '../entities/consumption-record.entity';
import { DeliveryZone } from '../entities/deliveryZone.entity';
import { Ingredient } from '../entities/ingredient.entity';
import { IngredientPriceLog } from '../entities/ingredient-price-log.entity';
import { Invoice } from '../entities/invoice.entity';
import { InvoiceSetting } from '../entities/invoiceSetting.entity';
import { LowStockNotification } from '../entities/low-stock-notification.entity';
import { MenuCategory } from '../entities/menuCategory.entity';
import { MenuItem } from '../entities/menuItem.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/orderItem.entity';
import { Payment } from '../entities/payment.entity';
import { Permission } from '../entities/permission.entity';
import { PhysicalStockVerification } from '../entities/physical-stock-verification.entity';
import { PurchaseInvoice } from '../entities/purchase-invoice.entity';
import { PurchaseOrder } from '../entities/purchase-order.entity';
import { PurchaseOrderLine } from '../entities/purchase-order-line.entity';
import { PurchasePriceHistory } from '../entities/purchase-price-history.entity';
import { PurchaseRequisition } from '../entities/purchase-requisition.entity';
import { PurchaseRequisitionLine } from '../entities/purchase-requisition-line.entity';
import { Recipe } from '../entities/recipe.entity';
import { RecipeCostSnapshot } from '../entities/recipe-cost-snapshot.entity';
import { RecipeIngredient } from '../entities/recipe-ingredient.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { Restaurant } from '../entities/restaurant.entity';
import { Role } from '../entities/role.entity';
import { StockAdjustment } from '../entities/stock-adjustment.entity';
import { StockBatch } from '../entities/stock-batch.entity';
import { StockMovement } from '../entities/stock-movement.entity';
import { StockTransfer } from '../entities/stock-transfer.entity';
import { Supplier } from '../entities/supplier.entity';
import { SupplierPayment } from '../entities/supplier-payment.entity';
import { Table } from '../entities/table.entity';
import { User } from '../entities/user.entity';
import { WastageSpoilage } from '../entities/wastage-spoilage.entity';
import { WhatsAppConfig } from '../entities/whatsappConfig.entity';

import { InventoryService, InsufficientStockError } from '../inventory/inventory.service';
import { PurchasingService } from '../purchasing/purchasing.service';
import { RecipesService } from '../recipes/recipes.service';

let supplierSeq = 0;

const ENTITIES = [
  ConsumptionRecord, Ingredient, IngredientPriceLog, LowStockNotification,
  PhysicalStockVerification, PurchaseInvoice, PurchaseOrderLine, PurchaseOrder,
  PurchasePriceHistory, PurchaseRequisitionLine, PurchaseRequisition, Recipe,
  RecipeCostSnapshot, RecipeIngredient, StockAdjustment, StockBatch,
  StockMovement, StockTransfer, Supplier, SupplierPayment, WastageSpoilage,
];

let ds: DataSource;
let dbPath: string;
let inv: InventoryService;
let pur: PurchasingService;
let rec: RecipesService;
const R = <T extends ObjectLiteral>(e: EntityTarget<T>): Repository<T> => ds.getRepository(e);

let tomato: Ingredient, cheese1: Ingredient, cheese2: Ingredient, bun: Ingredient, patty: Ingredient, flour: Ingredient;

const clearDb = async () => {
  await ds.query('PRAGMA foreign_keys = OFF');
  for (const ent of ENTITIES) {
    await ds.getRepository(ent).clear();
  }
  await ds.query('PRAGMA foreign_keys = ON');
};

const setupServices = async () => {
  inv = new InventoryService(
    R(Ingredient), R(StockBatch), R(StockMovement), R(StockAdjustment),
    R(StockTransfer), R(WastageSpoilage), R(PhysicalStockVerification),
    R(LowStockNotification), R(Recipe), R(RecipeIngredient), R(ConsumptionRecord),
    R(IngredientPriceLog), ds,
  );
  pur = new PurchasingService(
    R(Supplier), R(PurchaseRequisition), R(PurchaseRequisitionLine),
    R(PurchaseOrder), R(PurchaseOrderLine), R(PurchaseInvoice),
    R(SupplierPayment), R(PurchasePriceHistory), R(Ingredient), R(StockBatch), inv,
  );
  rec = new RecipesService(R(Recipe), R(RecipeIngredient), R(Ingredient), R(RecipeCostSnapshot), R(IngredientPriceLog), R(ConsumptionRecord));
};

beforeAll(async () => {
  dbPath = `/tmp/restaurant-test-${Date.now()}.sqlite`;
  ds = new DataSource({
    type: 'sqlite',
    database: dbPath,
    driver: sqlite3,
    entities: ENTITIES,
    synchronize: true,
    logging: false,
  });
  await ds.initialize();
  await setupServices();
});

beforeEach(async () => {
  await clearDb();
  await setupServices();
  tomato = await createIng('b1', { name: 'Tomato', sku: 'TOM-001', reorderPoint: 5, currentUnitCost: 2 });
  cheese1 = await createIng('b1', { name: 'Cheese', sku: 'CHZ-001', currentUnitCost: 6 });
  cheese2 = await createIng('b2', { name: 'Cheese', sku: 'CHZ-001', currentUnitCost: 6 });
  bun = await createIng('b1', { name: 'Buns', sku: 'BUN-001', unit: 'pc', reorderPoint: 5, currentUnitCost: 0.5 });
  patty = await createIng('b1', { name: 'Patty', sku: 'PAT-001', unit: 'pc', currentUnitCost: 1 });
  flour = await createIng('b1', { name: 'Flour', sku: 'FLR-001', currentUnitCost: 0 });
});

afterAll(async () => {
  await ds.destroy();
  try { require('fs').unlinkSync(dbPath); } catch { /* ignore */ }
});

const createIng = (branchId: string, overrides: any) =>
  R(Ingredient).save({
    branchId,
    name: 'X', sku: 'SKU-0', unit: 'kg', reorderPoint: 0, reorderQty: 0,
    currentUnitCost: 0, isActive: true,
    ...overrides,
  });

describe('Inventory module', () => {
  it('receives stock, tracks batch and weighted-average cost', async () => {
    const b1 = await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'B001', quantity: 10, unitCost: 2 });
    expect((await inv.currentStock('b1', tomato.id)).toFixed(3)).toBe('10.000');
    expect(b1.quantityRemaining).toBe(10);
    const b2 = await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'B002', quantity: 10, unitCost: 4 });
    tomato = (await R(Ingredient).findOneBy({ id: tomato.id }))!;
    expect(tomato.currentUnitCost).toBe(3);
    expect((await R(StockMovement).count({ where: { type: 'receipt' } }))).toBe(2);
    expect(await R(IngredientPriceLog).count()).toBe(1);
  });

  it('allocates FIFO oldest batch first', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'OLD', quantity: 5, unitCost: 2 });
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'NEW', quantity: 10, unitCost: 3 });
    const alloc = await inv.allocateBatches(tomato.id, 7, 'FIFO');
    expect(alloc.map((a) => [a.batch.batchNo, Number(a.quantity)])).toEqual([['OLD', 5], ['NEW', 2]]);
    const stock = await inv.currentStock('b1', tomato.id);
    expect(stock).toBe(15);
  });

  it('allocates FEFO nearest expiry first', async () => {
    const soon = new Date(); soon.setDate(soon.getDate() + 2);
    const late = new Date(); late.setDate(late.getDate() + 10);
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'LATE', expiryDate: late.toISOString().slice(0, 10), quantity: 10, unitCost: 2 });
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'SOON', expiryDate: soon.toISOString().slice(0, 10), quantity: 10, unitCost: 2 });
    const alloc = await inv.allocateBatches(tomato.id, 4, 'FEFO');
    expect(alloc[0].batch.batchNo).toBe('SOON');
  });

  it('skips expired batches', async () => {
    const expired = new Date(); expired.setDate(expired.getDate() - 1);
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'EXP', expiryDate: expired.toISOString().slice(0, 10), quantity: 10, unitCost: 2 });
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'GOOD', quantity: 10, unitCost: 2 });
    const alloc = await inv.allocateBatches(tomato.id, 3, 'FIFO');
    expect(alloc.map((a) => a.batch.batchNo)).toEqual(['GOOD']);
  });

  it('rejects insufficient stock', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'LITTLE', quantity: 2, unitCost: 2 });
    await expect(inv.allocateBatches(tomato.id, 5, 'FIFO')).rejects.toBeInstanceOf(InsufficientStockError);
  });

  it('adjusts and records wastage', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'B1', quantity: 10, unitCost: 2 });
    const { after } = await inv.adjustStock({ branchId: 'b1', ingredientId: tomato.id, quantityDelta: -2, reason: 'damage' });
    expect(after).toBe(8);
    await inv.recordWastage({ branchId: 'b1', ingredientId: tomato.id, quantity: 3, reason: 'spoilage', isExpiryRelated: true });
    expect((await inv.currentStock('b1', tomato.id)).toFixed(3)).toBe('5.000');
    expect(await R(WastageSpoilage).count({ where: { isExpiryRelated: true } })).toBe(1);
  });

  it('posts physical verification variance', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'B1', quantity: 10, unitCost: 2 });
    const v = await inv.verifyStock({ branchId: 'b1', ingredientId: tomato.id, batchId: 'B1', countedQuantity: 7, verifiedBy: 'auditor' });
    expect(v.variance).toBe(-3);
    expect((await inv.currentStock('b1', tomato.id)).toFixed(3)).toBe('7.000');
  });

  it('transfers stock between independent branches', async () => {
    const chzBatch = await inv.receiveStock({ branchId: 'b1', ingredientId: cheese1.id, batchNo: 'CHZ-1', quantity: 10, unitCost: 6 });
    await inv.transferStock({ fromBranchId: 'b1', toBranchId: 'b2', ingredientId: cheese1.id, batchId: chzBatch.id, quantity: 4 });
    const destBatches = await R(StockBatch).find({ where: { ingredientId: cheese2.id } });
    console.log('DEBUG dest batches for cheese2:', JSON.stringify(destBatches.map((b: any) => ({ id: b.id, batchNo: b.batchNo, qty: Number(b.quantityRemaining) }))));
    const destIng = await R(Ingredient).findOne({ where: { branchId: 'b2', sku: 'CHZ-001' } });
    console.log('DEBUG destIngredient found:', destIng!.id, 'cheese2.id:', cheese2.id);
    expect((await inv.currentStock('b1', cheese1.id)).toFixed(3)).toBe('6.000');
    expect((await inv.currentStock('b2', cheese2.id)).toFixed(3)).toBe('4.000');
  });

  it('raises low-stock notifications at/below reorder point', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: tomato.id, batchNo: 'B1', quantity: 2, unitCost: 2 });
    const notifs = await inv.checkLowStock('b1');
    expect(notifs.some((n) => n.ingredientId === tomato.id)).toBe(true);
    expect(notifs.some((n) => n.ingredientId === cheese1.id)).toBe(false);
  });
});

describe('Recipe costing module', () => {
  let recipe: Recipe;
  beforeEach(async () => {
    recipe = await R(Recipe).save({
      branchId: 'b1', menuItemId: 'M-BURGER', menuItemCode: 'BURGER',
      name: 'Burger', portionSize: 1, portionUnit: 'pc', sellingPrice: 12, isActive: true,
    } as any);
    await R(RecipeIngredient).save([
      { recipe: { id: recipe.id } as Recipe, ingredient: { id: bun.id } as Ingredient, quantityPerPortion: 1, unit: 'pc' },
      { recipe: { id: recipe.id } as Recipe, ingredient: { id: patty.id } as Ingredient, quantityPerPortion: 2, unit: 'pc' },
    ] as any);
  });

  it('computes recipe cost, food cost % and gross profit', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: bun.id, batchNo: 'BUN-1', quantity: 10, unitCost: 0.5 });
    await inv.receiveStock({ branchId: 'b1', ingredientId: patty.id, batchNo: 'PAT-1', quantity: 20, unitCost: 1 });
    const { snapshot, lines } = await rec.computeRecipeCost({ recipeId: recipe.id, sellingPrice: 12 });
    expect(snapshot.totalRecipeCost).toBe(2.5); // 1*0.5 + 2*1
    expect(snapshot.foodCostPct).toBe(20.83); // 2.5 / 12
    expect(snapshot.grossProfit).toBe(9.5);
    expect(snapshot.grossProfitPct).toBe(79.17);
    expect(lines.length).toBe(2);
  });

  it('tracks ingredient price changes', async () => {
    const log = await rec.trackPriceChange({ ingredientId: patty.id, oldUnitCost: 1, newUnitCost: 1.2, sourceType: 'po' });
    expect(log.newUnitCost).toBe(1.2);
    expect(await R(IngredientPriceLog).count()).toBe(1);
  });

  it('estimates gross profit per menu item', async () => {
    await inv.receiveStock({ branchId: 'b1', ingredientId: bun.id, batchNo: 'BUN-1', quantity: 10, unitCost: 0.5 });
    await inv.receiveStock({ branchId: 'b1', ingredientId: patty.id, batchNo: 'PAT-1', quantity: 20, unitCost: 1 });
    const est = await rec.estimateGrossProfit({ menuItemId: 'M-BURGER', branchId: 'b1', quantity: 10 });
    expect(est.grossProfitPerPortion).toBe(9.5);
    expect(est.totalGrossProfit).toBe(95);
  });
});

describe('Auto-deduction on order completion', () => {
  let recipe: Recipe;
  beforeEach(async () => {
    recipe = await R(Recipe).save({
      branchId: 'b1', menuItemId: 'M-BURGER-2', menuItemCode: 'BURGER',
      name: 'Burger', portionSize: 1, sellingPrice: 12, isActive: true,
    } as any);
    await R(RecipeIngredient).save([
      { recipe: { id: recipe.id } as Recipe, ingredient: { id: bun.id } as Ingredient, quantityPerPortion: 1 },
      { recipe: { id: recipe.id } as Recipe, ingredient: { id: patty.id } as Ingredient, quantityPerPortion: 2 },
    ] as any);
    await inv.receiveStock({ branchId: 'b1', ingredientId: bun.id, batchNo: 'BUN-1', quantity: 10, unitCost: 0.5 });
    await inv.receiveStock({ branchId: 'b1', ingredientId: patty.id, batchNo: 'PAT-1', quantity: 20, unitCost: 1 });
  });

  it('deducts recipe stock when order completes (delivered)', async () => {
    const { movements, consumption } = await inv.deductForOrder({
      id: 'ORD-1', orderNumber: 'ORD-1', branchId: 'b1',
      items: [{ menuItemId: 'M-BURGER-2', quantity: 3 }],
    });
    expect((await inv.currentStock('b1', bun.id)).toFixed(3)).toBe('7.000');
    expect((await inv.currentStock('b1', patty.id)).toFixed(3)).toBe('14.000');
    expect(movements.filter((m) => m.type === 'deduction').length).toBeGreaterThan(0);
    expect(consumption.length).toBe(2);
    for (const c of consumption) expect(c.variance).toBe(0);
  });

  it('blocks completion when stock is insufficient', async () => {
    await expect(inv.deductForOrder({
      id: 'ORD-2', orderNumber: 'ORD-2', branchId: 'b1',
      items: [{ menuItemId: 'M-BURGER-2', quantity: 11 }],
    })).rejects.toBeInstanceOf(InsufficientStockError);
    expect((await inv.currentStock('b1', bun.id)).toFixed(3)).toBe('10.000');
  });

  it('records actual vs theoretical consumption and variance report', async () => {
    await inv.deductForOrder({
      id: 'ORD-3', orderNumber: 'ORD-3', branchId: 'b1',
      items: [{ menuItemId: 'M-BURGER-2', quantity: 3 }],
    });
    const report = await rec.actualVsTheoretical({ branchId: 'b1' });
    const bunRow = report.find((r) => r.ingredientId === bun.id)!;
    expect(bunRow.theoretical).toBe(3);
    expect(bunRow.actual).toBe(3);
    expect(bunRow.variance).toBe(0);
  });
});

describe('Purchasing module', () => {
  let supplier: Supplier;
  beforeEach(async () => {
    supplier = await R(Supplier).save({ name: `FreshVeg Co #${++supplierSeq}`, email: 'ali@freshveg.example', paymentTerms: '14' } as any);
  });

  it('receives a PO into stock and records price history', async () => {
    const t = await R(Ingredient).save({ branchId: 'b1', name: 'Tomato', sku: 'TOM-PO', unit: 'kg', currentUnitCost: 2 } as any);
    const po = await pur.createPurchaseOrder({
      branchId: 'b1', supplierId: supplier.id, poNo: 'PO-100',
      lines: [{ ingredientId: t.id, batchNo: 'BATCH-A', quantityOrdered: 10, unitCost: 2.5 }],
    });
    expect(po.totalAmount).toBe(25);
    const poLine = (await R(PurchaseOrderLine).findOne({ where: { order: { id: po.id } } }))!;
    const received = await pur.receivePurchaseOrder(po.id, { [poLine.id]: 10 });
    expect(received.status).toBe('received');
    expect((await inv.currentStock('b1', t.id)).toFixed(3)).toBe('10.000');
    const updated = await R(Ingredient).findOneBy({ id: t.id });
    expect(updated!.currentUnitCost).toBe(2.5);
    expect(await R(PurchasePriceHistory).count()).toBe(1);
  });

  it('tracks supplier outstanding balance through invoice and payment', async () => {
    const t = await R(Ingredient).save({ branchId: 'b1', name: 'Tomato', sku: 'TOM-BAL', unit: 'kg', currentUnitCost: 5 } as any);
    const po = await pur.createPurchaseOrder({
      branchId: 'b1', supplierId: supplier.id, poNo: 'PO-300',
      lines: [{ ingredientId: t.id, quantityOrdered: 10, unitCost: 5 }],
    });
    await pur.receivePurchaseOrder(po.id, { [(await R(PurchaseOrderLine).findOne({ where: { order: { id: po.id } } }))!.id]: 10 });
    const invc = await pur.createInvoice({ supplierId: supplier.id, orderId: po.id, invoiceNo: 'INV-1', invoiceDate: '2026-01-01', dueDate: '2026-02-01', amount: 50, taxAmount: 5 });
    expect(await pur.outstandingBalance(supplier.id)).toBe(50);
    await pur.recordPayment({ supplierId: supplier.id, invoiceId: invc.id, amount: 30, method: 'bank', reference: 'R1' });
    expect(await pur.outstandingBalance(supplier.id)).toBe(20);
    await pur.recordPayment({ supplierId: supplier.id, invoiceId: invc.id, amount: 20, method: 'bank', reference: 'R2' });
    const invc2 = (await R(PurchaseInvoice).findOneBy({ id: invc.id }))!;
    expect(invc2!.status).toBe('paid');
    expect(await pur.outstandingBalance(supplier.id)).toBe(0);
  });

  it('produces supplier-wise report', async () => {
    const t = await R(Ingredient).save({ branchId: 'b1', name: 'Tomato', sku: 'TOM-REP', unit: 'kg', currentUnitCost: 2 } as any);
    const po = await pur.createPurchaseOrder({
      branchId: 'b1', supplierId: supplier.id, poNo: 'PO-R1',
      lines: [{ ingredientId: t.id, quantityOrdered: 10, unitCost: 2 }],
    });
    await pur.receivePurchaseOrder(po.id, { [(await R(PurchaseOrderLine).findOne({ where: { order: { id: po.id } } }))!.id]: 10 });
    const report = await pur.supplierReport(supplier.id);
    expect(report.supplier).toContain('FreshVeg Co');
    expect(report.poCount).toBe(1);
    expect(report.poSpend).toBe(20);
    expect(typeof report.outstandingBalance).toBe('number');
  });
});
