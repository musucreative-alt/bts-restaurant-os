import {
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  SalesDailyWeeklyMonthly,
  SalesByItem,
  SalesByCategory,
  SalesByEmployee,
  SalesByPaymentMethod,
  ItemMovementReport,
  InventoryValuation,
  FoodCostWastage,
  ExpensesProfitability,
  HourlySalesTrend,
  BranchComparison,
} from './entities/reports.entities';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(SalesDailyWeeklyMonthly)
    private readonly sdwmRepo: Repository<SalesDailyWeeklyMonthly>,
    @InjectRepository(SalesByItem)
    private readonly sbiRepo: Repository<SalesByItem>,
    @InjectRepository(SalesByCategory)
    private readonly sbcRepo: Repository<SalesByCategory>,
    @InjectRepository(SalesByEmployee)
    private readonly sbeRepo: Repository<SalesByEmployee>,
    @InjectRepository(SalesByPaymentMethod)
    private readonly sbpmRepo: Repository<SalesByPaymentMethod>,
    @InjectRepository(ItemMovementReport)
    private readonly imrRepo: Repository<ItemMovementReport>,
    @InjectRepository(InventoryValuation)
    private readonly ivRepo: Repository<InventoryValuation>,
    @InjectRepository(FoodCostWastage)
    private readonly fcwRepo: Repository<FoodCostWastage>,
    @InjectRepository(ExpensesProfitability)
    private readonly epRepo: Repository<ExpensesProfitability>,
    @InjectRepository(HourlySalesTrend)
    private readonly hstRepo: Repository<HourlySalesTrend>,
    @InjectRepository(BranchComparison)
    private readonly bcRepo: Repository<BranchComparison>,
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
      order: { [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'DESC' } as any,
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

  async getSalesDailyWeeklyMonthly(query: PaginationDto) {
    return this.paginate(this.sdwmRepo, query);
  }

  async createSalesDailyWeeklyMonthly(dto: any) {
    const entity = this.sdwmRepo.create({ ...dto, branchId: dto.branchId });
    return this.sdwmRepo.save(entity);
  }

  async getSalesByItem(query: PaginationDto) {
    return this.paginate(this.sbiRepo, query);
  }

  async createSalesByItem(dto: any) {
    const entity = this.sbiRepo.create({ ...dto, branchId: dto.branchId });
    return this.sbiRepo.save(entity);
  }

  async getSalesByCategory(query: PaginationDto) {
    return this.paginate(this.sbcRepo, query);
  }

  async createSalesByCategory(dto: any) {
    const entity = this.sbcRepo.create({ ...dto, branchId: dto.branchId });
    return this.sbcRepo.save(entity);
  }

  async getSalesByEmployee(query: PaginationDto) {
    return this.paginate(this.sbeRepo, query);
  }

  async createSalesByEmployee(dto: any) {
    const entity = this.sbeRepo.create({ ...dto, branchId: dto.branchId });
    return this.sbeRepo.save(entity);
  }

  async getSalesByPaymentMethod(query: PaginationDto) {
    return this.paginate(this.sbpmRepo, query);
  }

  async createSalesByPaymentMethod(dto: any) {
    const entity = this.sbpmRepo.create({ ...dto, branchId: dto.branchId });
    return this.sbpmRepo.save(entity);
  }

  async getItemMovement(query: PaginationDto) {
    return this.paginate(this.imrRepo, query);
  }

  async createItemMovement(dto: any) {
    const entity = this.imrRepo.create({ ...dto, branchId: dto.branchId });
    return this.imrRepo.save(entity);
  }

  async getInventoryValuation(query: PaginationDto) {
    return this.paginate(this.ivRepo, query);
  }

  async createInventoryValuation(dto: any) {
    const entity = this.ivRepo.create({ ...dto, branchId: dto.branchId });
    return this.ivRepo.save(entity);
  }

  async getFoodCostWastage(query: PaginationDto) {
    return this.paginate(this.fcwRepo, query);
  }

  async createFoodCostWastage(dto: any) {
    const entity = this.fcwRepo.create({ ...dto, branchId: dto.branchId });
    return this.fcwRepo.save(entity);
  }

  async getExpensesProfitability(query: PaginationDto) {
    return this.paginate(this.epRepo, query);
  }

  async createExpensesProfitability(dto: any) {
    const entity = this.epRepo.create({ ...dto, branchId: dto.branchId });
    return this.epRepo.save(entity);
  }

  async getHourlySalesTrend(query: PaginationDto) {
    return this.paginate(this.hstRepo, query);
  }

  async createHourlySalesTrend(dto: any) {
    const entity = this.hstRepo.create({ ...dto, branchId: dto.branchId });
    return this.hstRepo.save(entity);
  }

  async getBranchComparison(query: PaginationDto) {
    return this.paginate(this.bcRepo, query);
  }

  async createBranchComparison(dto: any) {
    const entity = this.bcRepo.create({ ...dto, branchId: dto.branchId });
    return this.bcRepo.save(entity);
  }
}
