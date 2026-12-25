import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  EmployeeProfile,
  RolePermission,
  Attendance,
  ShiftSchedule,
  StaffLoginLogout,
  CashierWaiterAssignment,
  StaffActivityLog,
  SalaryPayrollRecord,
  PerformanceReport,
} from './entities/staff.entities';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(EmployeeProfile)
    private readonly epRepo: Repository<EmployeeProfile>,
    @InjectRepository(RolePermission)
    private readonly rpRepo: Repository<RolePermission>,
    @InjectRepository(Attendance)
    private readonly attRepo: Repository<Attendance>,
    @InjectRepository(ShiftSchedule)
    private readonly ssRepo: Repository<ShiftSchedule>,
    @InjectRepository(StaffLoginLogout)
    private readonly llRepo: Repository<StaffLoginLogout>,
    @InjectRepository(CashierWaiterAssignment)
    private readonly caRepo: Repository<CashierWaiterAssignment>,
    @InjectRepository(StaffActivityLog)
    private readonly alRepo: Repository<StaffActivityLog>,
    @InjectRepository(SalaryPayrollRecord)
    private readonly prRepo: Repository<SalaryPayrollRecord>,
    @InjectRepository(PerformanceReport)
    private readonly perfRepo: Repository<PerformanceReport>,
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

  // Employee Profiles
  async getEmployees(query: PaginationDto) {
    return this.paginate(this.epRepo, query);
  }

  async createEmployee(dto: any) {
    const entity = this.epRepo.create({ ...dto, branchId: dto.branchId });
    return this.epRepo.save(entity);
  }

  async updateEmployee(id: string, dto: any) {
    const entity = await this.epRepo.findOne({ where: { id } });
    if (!entity) {
      throw new NotFoundException('Employee not found');
    }
    Object.assign(entity, dto);
    return this.epRepo.save(entity);
  }

  // Role Permissions
  async getRolePermissions(query: PaginationDto) {
    return this.paginate(this.rpRepo, query);
  }

  async createRolePermission(dto: any) {
    const entity = this.rpRepo.create(dto);
    return this.rpRepo.save(entity);
  }

  // Attendance
  async getAttendance(query: PaginationDto) {
    return this.paginate(this.attRepo, query);
  }

  async markAttendance(dto: any) {
    const entity = this.attRepo.create({ ...dto, branchId: dto.branchId });
    return this.attRepo.save(entity);
  }

  // Shift Scheduling
  async getShiftSchedules(query: PaginationDto) {
    return this.paginate(this.ssRepo, query);
  }

  async createShiftSchedule(dto: any) {
    const entity = this.ssRepo.create({ ...dto, branchId: dto.branchId });
    return this.ssRepo.save(entity);
  }

  // Login/Logout
  async getLoginLogout(query: PaginationDto) {
    return this.paginate(this.llRepo, query);
  }

  async recordLoginLogout(dto: any) {
    const entity = this.llRepo.create({ ...dto, branchId: dto.branchId });
    return this.llRepo.save(entity);
  }

  // Cashier/Waiter Assignment
  async getAssignments(query: PaginationDto) {
    return this.paginate(this.caRepo, query);
  }

  async createAssignment(dto: any) {
    const entity = this.caRepo.create({ ...dto, branchId: dto.branchId });
    return this.caRepo.save(entity);
  }

  // Activity Logs
  async getActivityLogs(query: PaginationDto) {
    return this.paginate(this.alRepo, query);
  }

  async createActivityLog(dto: any) {
    const entity = this.alRepo.create({ ...dto, branchId: dto.branchId });
    return this.alRepo.save(entity);
  }

  // Payroll
  async getPayroll(query: PaginationDto) {
    return this.paginate(this.prRepo, query);
  }

  async createPayroll(dto: any) {
    const entity = this.prRepo.create({ ...dto, branchId: dto.branchId });
    return this.prRepo.save(entity);
  }

  // Performance Reports
  async getPerformance(query: PaginationDto) {
    return this.paginate(this.perfRepo, query);
  }

  async createPerformance(dto: any) {
    const entity = this.perfRepo.create({ ...dto, branchId: dto.branchId });
    return this.perfRepo.save(entity);
  }
}
