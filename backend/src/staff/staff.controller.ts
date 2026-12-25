import {
  Controller,
  Get,
  Post,
  Patch,
  Query,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../common/dto/pagination.dto';
import { StaffService } from './staff.service';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('staff')
@ApiBearerAuth()
@Controller('api/v1/staff')
@UseGuards(RolesGuard, PermissionsGuard)
export class StaffController {
  constructor(private readonly service: StaffService) {}

  // Employee Profiles
  @Get('employees')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('staff:read')
  getEmployees(@Query() query: PaginationDto) {
    return this.service.getEmployees(query);
  }

  @Post('employees')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  createEmployee(@Body() dto: any) {
    return this.service.createEmployee(dto);
  }

  @Patch('employees/:id')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  updateEmployee(@Param('id') id: string, @Body() dto: any) {
    return this.service.updateEmployee(id, dto);
  }

  // Role Permissions
  @Get('role-permissions')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:read')
  getRolePermissions(@Query() query: PaginationDto) {
    return this.service.getRolePermissions(query);
  }

  @Post('role-permissions')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  createRolePermission(@Body() dto: any) {
    return this.service.createRolePermission(dto);
  }

  // Attendance
  @Get('attendance')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('staff:read')
  getAttendance(@Query() query: PaginationDto) {
    return this.service.getAttendance(query);
  }

  @Post('attendance')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter')
  @Permissions('staff:write')
  markAttendance(@Body() dto: any) {
    return this.service.markAttendance(dto);
  }

  // Shift Scheduling
  @Get('shift-schedules')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:read')
  getShiftSchedules(@Query() query: PaginationDto) {
    return this.service.getShiftSchedules(query);
  }

  @Post('shift-schedules')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  createShiftSchedule(@Body() dto: any) {
    return this.service.createShiftSchedule(dto);
  }

  // Login/Logout
  @Get('login-logout')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('staff:read')
  getLoginLogout(@Query() query: PaginationDto) {
    return this.service.getLoginLogout(query);
  }

  @Post('login-logout')
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter')
  @Permissions('staff:write')
  recordLoginLogout(@Body() dto: any) {
    return this.service.recordLoginLogout(dto);
  }

  // Cashier/Waiter Assignment
  @Get('assignments')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:read')
  getAssignments(@Query() query: PaginationDto) {
    return this.service.getAssignments(query);
  }

  @Post('assignments')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  createAssignment(@Body() dto: any) {
    return this.service.createAssignment(dto);
  }

  // Activity Logs
  @Get('activity-logs')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('staff:read')
  getActivityLogs(@Query() query: PaginationDto) {
    return this.service.getActivityLogs(query);
  }

  @Post('activity-logs')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  createActivityLog(@Body() dto: any) {
    return this.service.createActivityLog(dto);
  }

  // Payroll
  @Get('payroll')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('payroll:read')
  getPayroll(@Query() query: PaginationDto) {
    return this.service.getPayroll(query);
  }

  @Post('payroll')
  @Roles('admin', 'owner', 'accountant')
  @Permissions('payroll:write')
  createPayroll(@Body() dto: any) {
    return this.service.createPayroll(dto);
  }

  // Performance Reports
  @Get('performance')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('staff:read')
  getPerformance(@Query() query: PaginationDto) {
    return this.service.getPerformance(query);
  }

  @Post('performance')
  @Roles('admin', 'owner', 'manager')
  @Permissions('staff:write')
  createPerformance(@Body() dto: any) {
    return this.service.createPerformance(dto);
  }
}
