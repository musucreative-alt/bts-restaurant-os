import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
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
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmployeeProfile,
      RolePermission,
      Attendance,
      ShiftSchedule,
      StaffLoginLogout,
      CashierWaiterAssignment,
      StaffActivityLog,
      SalaryPayrollRecord,
      PerformanceReport,
    ]),
  ],
  controllers: [StaffController],
  providers: [StaffService],
  exports: [StaffService],
})
export class StaffModule {}
