export class EmployeeProfileDto {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: string;
  status?: string;
  employmentType?: string;
  address?: string;
  dateOfBirth?: string;
  dateOfJoining: string;
  baseSalary?: number;
  emergencyContact?: string;
  documentIds?: string;
}

export class RolePermissionDto {
  role: string;
  permissions: string[];
}

export class AttendanceDto {
  employeeId: string;
  attendanceDate: string;
  status: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked?: number;
  notes?: string;
  markedBy?: string;
}

export class ShiftScheduleDto {
  employeeId: string;
  shiftDate: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  assignedBy?: string;
  notes?: string;
}

export class StaffLoginLogoutDto {
  employeeId: string;
  action: 'LOGIN' | 'LOGOUT';
  loginTime: string;
  logoutTime?: string;
  ipAddress?: string;
  deviceInfo?: string;
}

export class CashierWaiterAssignmentDto {
  employeeId: string;
  assignmentType: 'CASHIER' | 'WAITER';
  assignmentDate: string;
  orderIds?: string;
  handledSales?: number;
  isActive?: boolean;
}

export class StaffActivityLogDto {
  employeeId: string;
  action: string;
  details?: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
}

export class SalaryPayrollRecordDto {
  employeeId: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  baseSalary: number;
  allowances?: number;
  bonuses?: number;
  deductions?: number;
  netPay: number;
  paidOn?: string;
  status?: 'PENDING' | 'PAID' | 'CANCELLED';
  notes?: string;
}

export class PerformanceReportDto {
  employeeId: string;
  reviewPeriodStart: string;
  reviewPeriodEnd: string;
  rating: number;
  salesHandled?: number;
  ordersHandled?: number;
  attendanceScore?: number;
  comments?: string;
  metrics?: Record<string, any>;
  reviewedBy?: string;
}
