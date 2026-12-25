import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DailySalesSummary,
  CashBankTransaction,
  ExpenseCategory,
  Expense,
  CashInOut,
  PaymentReconciliation,
  TaxReport,
  PurchaseSummary,
  SalesSummary,
  ProfitAndLoss,
  ShiftClosing,
  CashierReconciliation,
  SupplierBalance,
} from './entities/accounts.entities';
import { PaginationDto } from '../common/dto/pagination.dto';
import { AuditLog } from '../common/entities/audit-log.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(DailySalesSummary)
    private readonly dssRepo: Repository<DailySalesSummary>,
    @InjectRepository(CashBankTransaction)
    private readonly cbtRepo: Repository<CashBankTransaction>,
    @InjectRepository(ExpenseCategory)
    private readonly ecRepo: Repository<ExpenseCategory>,
    @InjectRepository(Expense)
    private readonly expRepo: Repository<Expense>,
    @InjectRepository(CashInOut)
    private readonly cioRepo: Repository<CashInOut>,
    @InjectRepository(PaymentReconciliation)
    private readonly prRepo: Repository<PaymentReconciliation>,
    @InjectRepository(TaxReport)
    private readonly trRepo: Repository<TaxReport>,
    @InjectRepository(PurchaseSummary)
    private readonly psRepo: Repository<PurchaseSummary>,
    @InjectRepository(SalesSummary)
    private readonly ssRepo: Repository<SalesSummary>,
    @InjectRepository(ProfitAndLoss)
    private readonly plRepo: Repository<ProfitAndLoss>,
    @InjectRepository(ShiftClosing)
    private readonly scRepo: Repository<ShiftClosing>,
    @InjectRepository(CashierReconciliation)
    private readonly crRepo: Repository<CashierReconciliation>,
    @InjectRepository(SupplierBalance)
    private readonly sbRepo: Repository<SupplierBalance>,
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  private paginate<T extends object>(
    repo: Repository<T>,
    query: PaginationDto & { branchId?: string },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};
    if (query.branchId) {
      where.branchId = query.branchId;
    }

    return repo.findAndCount({
      where,
      skip,
      take: limit,
      order: {
        [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'DESC',
      } as any,
    }).then(([data, total]) => ({
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }));
  }

  // Daily Sales Summary
  async getDailySales(query: PaginationDto) {
    return this.paginate(this.dssRepo, query);
  }

  async createDailySales(dto: any) {
    const entity = this.dssRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.dssRepo.save(entity);
    return [saved];
  }

  // Cash & Bank Transactions
  async getCashBank(query: PaginationDto) {
    return this.paginate(this.cbtRepo, query);
  }

  async createCashBank(dto: any) {
    const entity = this.cbtRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.cbtRepo.save(entity);
    return [saved];
  }

  // Expense Categories
  async getExpenseCategories(query: PaginationDto) {
    return this.paginate(this.ecRepo, query);
  }

  async createExpenseCategory(dto: any) {
    const entity = this.ecRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.ecRepo.save(entity);
    return [saved];
  }

  // Expenses
  async getExpenses(query: PaginationDto) {
    return this.paginate(this.expRepo, query);
  }

  async createExpense(dto: any) {
    const entity = this.expRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.expRepo.save(entity);
    return [saved];
  }

  // Cash In/Out
  async getCashInOut(query: PaginationDto) {
    return this.paginate(this.cioRepo, query);
  }

  async createCashInOut(dto: any) {
    const entity = this.cioRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.cioRepo.save(entity);
    return [saved];
  }

  // Payment Reconciliation
  async getPaymentReconciliation(query: PaginationDto) {
    return this.paginate(this.prRepo, query);
  }

  async createPaymentReconciliation(dto: any) {
    const entity = this.prRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.prRepo.save(entity);
    return [saved];
  }

  // Tax Reports
  async getTaxReports(query: PaginationDto) {
    return this.paginate(this.trRepo, query);
  }

  async createTaxReport(dto: any) {
    const entity = this.trRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.trRepo.save(entity);
    return [saved];
  }

  async fileTaxReport(id: string) {
    const report = await this.trRepo.findOne({ where: { id } });
    if (!report) {
      throw new NotFoundException('Tax report not found');
    }
    report.status = 'FILED';
    return this.trRepo.save(report);
  }

  // Purchase Summaries
  async getPurchaseSummaries(query: PaginationDto) {
    return this.paginate(this.psRepo, query);
  }

  async createPurchaseSummary(dto: any) {
    const entity = this.psRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.psRepo.save(entity);
    return [saved];
  }

  // Sales Summaries
  async getSalesSummaries(query: PaginationDto) {
    return this.paginate(this.ssRepo, query);
  }

  async createSalesSummary(dto: any) {
    const entity = this.ssRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.ssRepo.save(entity);
    return [saved];
  }

  // Profit & Loss
  async getProfitAndLoss(query: PaginationDto) {
    return this.paginate(this.plRepo, query);
  }

  async createProfitAndLoss(dto: any) {
    const entity = this.plRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.plRepo.save(entity);
    return [saved];
  }

  // Shift Closing
  async getShiftClosings(query: PaginationDto) {
    return this.paginate(this.scRepo, query);
  }

  async createShiftClosing(dto: any) {
    const entity = this.scRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.scRepo.save(entity);
    return [saved];
  }

  async closeShift(id: string) {
    const shift = await this.scRepo.findOne({ where: { id } });
    if (!shift) {
      throw new NotFoundException('Shift not found');
    }
    shift.status = 'CLOSED';
    shift.closedAt = new Date();
    return this.scRepo.save(shift);
  }

  // Cashier Reconciliation
  async getCashierReconciliations(query: PaginationDto) {
    return this.paginate(this.crRepo, query);
  }

  async createCashierReconciliation(dto: any) {
    const entity = this.crRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.crRepo.save(entity);
    return [saved];
  }

  async approveCashierReconciliation(id: string) {
    const rec = await this.crRepo.findOne({ where: { id } });
    if (!rec) {
      throw new NotFoundException('Reconciliation not found');
    }
    rec.status = 'APPROVED';
    rec.reconciledAt = new Date();
    return this.crRepo.save(rec);
  }

  // Supplier Balances
  async getSupplierBalances(query: PaginationDto) {
    return this.paginate(this.sbRepo, query);
  }

  async createSupplierBalance(dto: any) {
    const entity = this.sbRepo.create({ ...dto, branchId: dto.branchId });
    const saved = await this.sbRepo.save(entity);
    return [saved];
  }
}
