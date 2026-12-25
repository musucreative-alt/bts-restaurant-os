import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryService } from '../inventory/inventory.service';
import { Supplier } from '../entities/supplier.entity';
import { PurchaseRequisition } from '../entities/purchase-requisition.entity';
import { PurchaseRequisitionLine } from '../entities/purchase-requisition-line.entity';
import { PurchaseOrder } from '../entities/purchase-order.entity';
import { PurchaseOrderLine } from '../entities/purchase-order-line.entity';
import { PurchaseInvoice } from '../entities/purchase-invoice.entity';
import { SupplierPayment } from '../entities/supplier-payment.entity';
import { PurchasePriceHistory } from '../entities/purchase-price-history.entity';
import { Ingredient } from '../entities/ingredient.entity';
import { StockBatch } from '../entities/stock-batch.entity';

export class CreateSupplierDto {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  paymentTerms?: '0' | '7' | '14' | '30' | '60';
}

export class CreateRequisitionDto {
  branchId: string;
  requisitionNo: string;
  requestedBy?: string;
  lines: { ingredientId: string; quantity: number; unit?: string; estimatedUnitCost?: number }[];
}

export class CreatePurchaseOrderDto {
  branchId: string;
  supplierId: string;
  poNo: string;
  expectedDate?: string;
  lines: {
    ingredientId: string;
    batchNo?: string;
    expiryDate?: string;
    quantityOrdered: number;
    unitCost: number;
  }[];
}

export type ReceivePurchaseOrderDto = Record<string, number>;

export class CreateInvoiceDto {
  supplierId: string;
  orderId?: string;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  amount: number;
  taxAmount?: number;
}

export class RecordPaymentDto {
  supplierId: string;
  invoiceId?: string;
  amount: number;
  method?: string;
  reference?: string;
}

@Injectable()
export class PurchasingService {
  constructor(
    @InjectRepository(Supplier) private readonly supplierRepo: Repository<Supplier>,
    @InjectRepository(PurchaseRequisition) private readonly requisitionRepo: Repository<PurchaseRequisition>,
    @InjectRepository(PurchaseRequisitionLine) private readonly requisitionLineRepo: Repository<PurchaseRequisitionLine>,
    @InjectRepository(PurchaseOrder) private readonly orderRepo: Repository<PurchaseOrder>,
    @InjectRepository(PurchaseOrderLine) private readonly orderLineRepo: Repository<PurchaseOrderLine>,
    @InjectRepository(PurchaseInvoice) private readonly invoiceRepo: Repository<PurchaseInvoice>,
    @InjectRepository(SupplierPayment) private readonly paymentRepo: Repository<SupplierPayment>,
    @InjectRepository(PurchasePriceHistory) private readonly priceHistoryRepo: Repository<PurchasePriceHistory>,
    @InjectRepository(Ingredient) private readonly ingredientRepo: Repository<Ingredient>,
    @InjectRepository(StockBatch) private readonly batchRepo: Repository<StockBatch>,
    private readonly inventory: InventoryService,
  ) {}

  async createSupplier(dto: CreateSupplierDto): Promise<Supplier> {
    const existing = await this.supplierRepo.findOne({ where: { name: dto.name } });
    if (existing) throw new BadRequestException('Supplier name already exists');
    const supplier = this.supplierRepo.create({
      ...dto,
      paymentTerms: dto.paymentTerms ?? '30',
      isActive: true,
    });
    return this.supplierRepo.save(supplier);
  }

  listSuppliers(): Promise<Supplier[]> {
    return this.supplierRepo.find({ where: { isActive: true }, order: { name: 'ASC' } });
  }

  async createRequisition(dto: CreateRequisitionDto): Promise<PurchaseRequisition> {
    const requisition = this.requisitionRepo.create({
      branchId: dto.branchId,
      requisitionNo: dto.requisitionNo,
      status: 'draft',
      requestedBy: dto.requestedBy ?? null,
    });
    const saved = await this.requisitionRepo.save(requisition);
    for (const line of dto.lines) {
      await this.requisitionLineRepo.save(
        this.requisitionLineRepo.create({
          requisition: { id: saved.id } as PurchaseRequisition,
          ingredientId: line.ingredientId,
          quantity: line.quantity,
          unit: line.unit ?? null,
          estimatedUnitCost: line.estimatedUnitCost ?? null,
        }),
      );
    }
    return this.requisitionRepo.findOne({ where: { id: saved.id }, relations: ['lines'] }) as Promise<PurchaseRequisition>;
  }

  async approveRequisition(id: string, approvedBy: string): Promise<PurchaseRequisition> {
    const req = await this.requisitionRepo.findOne({ where: { id } });
    if (!req) throw new NotFoundException('Requisition not found');
    req.status = 'approved';
    req.approvedBy = approvedBy;
    req.approvedAt = new Date();
    return this.requisitionRepo.save(req);
  }

  async createPurchaseOrder(dto: CreatePurchaseOrderDto): Promise<PurchaseOrder> {
    const order = this.orderRepo.create({
      branchId: dto.branchId,
      supplierId: dto.supplierId,
      poNo: dto.poNo,
      status: 'draft',
      expectedDate: dto.expectedDate ?? null,
      totalAmount: 0,
    });
    const saved = await this.orderRepo.save(order);
    let total = 0;
    for (const line of dto.lines) {
      const lineTotal = Number(line.quantityOrdered) * Number(line.unitCost);
      total += lineTotal;
      await this.orderLineRepo.save(
        this.orderLineRepo.create({
          order: { id: saved.id } as PurchaseOrder,
          ingredientId: line.ingredientId,
          batchNo: line.batchNo ?? null,
          expiryDate: line.expiryDate ?? null,
          quantityOrdered: Number(line.quantityOrdered),
          quantityReceived: 0,
          unitCost: Number(line.unitCost),
          lineTotal,
        }),
      );
    }
    saved.totalAmount = total;
    return this.orderRepo.save(saved);
  }

  async receivePurchaseOrder(poId: string, received: ReceivePurchaseOrderDto): Promise<PurchaseOrder> {
    const order = await this.orderRepo.findOne({ where: { id: poId }, relations: ['lines'] });
    if (!order) throw new NotFoundException('Purchase order not found');
    if (!['draft', 'sent', 'confirmed', 'partial'].includes(order.status)) {
      throw new BadRequestException(`PO cannot be received in status ${order.status}`);
    }

    let totalReceived = 0;
    let totalOrdered = 0;
    for (const line of order.lines) {
      totalOrdered += Number(line.quantityOrdered);
      const qty = Number(received[String(line.id)] ?? line.quantityOrdered);
      const toReceive = Math.min(qty, Number(line.quantityOrdered) - Number(line.quantityReceived));
      if (toReceive <= 0) continue;

      line.quantityReceived = Number(line.quantityReceived) + toReceive;
      await this.orderLineRepo.save(line);

      const ingredient = await this.ingredientRepo.findOne({ where: { id: line.ingredientId } });
      if (!ingredient) throw new NotFoundException(`Ingredient ${line.ingredientId} not found`);

      const prevCost = ingredient.currentUnitCost;
      await this.inventory.receiveStock({
        branchId: order.branchId,
        ingredientId: ingredient.id,
        batchNo: line.batchNo ?? `PO-${order.poNo}-${line.ingredientId}`,
        expiryDate: line.expiryDate ? line.expiryDate.toISOString().slice(0, 10) : undefined,
        quantity: toReceive,
        unitCost: Number(line.unitCost),
        purchaseOrderLineId: line.id,
      });
      const updated = await this.ingredientRepo.findOne({ where: { id: ingredient.id } });
      if (updated && updated.currentUnitCost !== prevCost) {
        await this.priceHistoryRepo.save(
          this.priceHistoryRepo.create({
            supplierId: order.supplierId,
            ingredientId: ingredient.id,
            unitCost: updated.currentUnitCost,
            sourceType: 'po',
            sourceId: order.id,
            supplier: { id: order.supplierId } as Supplier,
          }),
        );
      }
      totalReceived += toReceive;
    }

    if (totalReceived >= totalOrdered && totalOrdered > 0) {
      order.status = 'received';
      order.receivedDate = new Date();
    } else if (totalReceived > 0) {
      order.status = 'partial';
    }
    return this.orderRepo.save(order);
  }

  async createInvoice(dto: CreateInvoiceDto): Promise<PurchaseInvoice> {
    const invoice = this.invoiceRepo.create({
      orderId: dto.orderId ?? null,
      supplierId: dto.supplierId,
      invoiceNo: dto.invoiceNo,
      invoiceDate: new Date(dto.invoiceDate),
      dueDate: new Date(dto.dueDate),
      amount: Number(dto.amount),
      taxAmount: Number(dto.taxAmount ?? 0),
      status: 'received',
      isPoMatch: !!dto.orderId,
    });
    return this.invoiceRepo.save(invoice);
  }

  async recordPayment(dto: RecordPaymentDto): Promise<SupplierPayment> {
    const payment = this.paymentRepo.create({
      supplier: { id: dto.supplierId } as Supplier,
      supplierId: dto.supplierId,
      invoiceId: dto.invoiceId ?? null,
      invoice: dto.invoiceId ? { id: dto.invoiceId } as PurchaseInvoice : null,
      amount: Number(dto.amount),
      method: dto.method ?? null,
      reference: dto.reference ?? null,
    });
    const saved = await this.paymentRepo.save(payment);

    if (dto.invoiceId) {
      const invoice = await this.invoiceRepo.findOne({ where: { id: dto.invoiceId } });
      if (invoice) {
        const result = await this.paymentRepo
          .createQueryBuilder('payment')
          .select('SUM(payment.amount)', 'total')
          .where('payment.invoiceId = :invoiceId', { invoiceId: invoice.id })
          .getRawOne();
        const totalPaid = Number(result?.total ?? 0);
        if (totalPaid >= Number(invoice.amount) - 1e-9) {
          invoice.status = 'paid';
          await this.invoiceRepo.save(invoice);
        }
      }
    }
    return saved;
  }

  async outstandingBalance(supplierId: string): Promise<number> {
    const invoices = await this.invoiceRepo.find({ where: { supplierId } });
    const unpaid = invoices
      .filter((inv) => inv.status !== 'paid' && inv.status !== 'draft')
      .reduce((sum, inv) => sum + Number(inv.amount), 0);
    const payments = await this.paymentRepo.find({ where: { supplierId } });
    const paid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const balance = unpaid - paid;
    return balance > 0 ? balance : 0;
  }

  async supplierReport(supplierId: string): Promise<any> {
    const supplier = await this.supplierRepo.findOne({ where: { id: supplierId } });
    if (!supplier) throw new NotFoundException('Supplier not found');
    const orders = await this.orderRepo.find({ where: { supplierId } });
    const invoices = await this.invoiceRepo.find({ where: { supplierId } });
    const payments = await this.paymentRepo.find({ where: { supplierId } });
    const poSpend = orders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const invoiceAmount = invoices
      .filter((i) => i.status !== 'draft')
      .reduce((sum, i) => sum + Number(i.amount), 0);
    const paidAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const overdue = await this.invoiceRepo.count({
      where: { supplierId, status: 'overdue' },
    });
    return {
      supplier: supplier.name,
      paymentTerms: supplier.paymentTerms,
      poCount: orders.length,
      poSpend,
      invoiceAmount,
      paidAmount,
      outstandingBalance: await this.outstandingBalance(supplierId),
      overdueInvoiceCount: overdue,
    };
  }

  async priceHistory(ingredientId: string, supplierId?: string, limit = 50): Promise<PurchasePriceHistory[]> {
    const where: any = { ingredientId };
    if (supplierId) where.supplierId = supplierId;
    return this.priceHistoryRepo.find({ where, order: { effectiveFrom: 'DESC' }, take: limit });
  }
}
