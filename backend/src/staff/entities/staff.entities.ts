import { BaseEntity } from '../../common/entities/base.entity';
import { Entity, Column, Index } from 'typeorm';

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  TERMINATED = 'TERMINATED',
}

export enum EmploymentType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  TEMPORARY = 'TEMPORARY',
}

export enum Role {
  OWNER = 'OWNER',
  MANAGER = 'MANAGER',
  ACCOUNTANT = 'ACCOUNTANT',
  CASHIER = 'CASHIER',
  WAITER = 'WAITER',
  CHEF = 'CHEF',
  KITCHEN_STAFF = 'KITCHEN_STAFF',
  HOST = 'HOST',
  DELIVERY_BOY = 'DELIVERY_BOY',
}

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  LATE = 'LATE',
  HALF_DAY = 'HALF_DAY',
  LEAVE = 'LEAVE',
}

export enum ShiftType {
  MORNING = 'MORNING',
  AFTERNOON = 'AFTERNOON',
  EVENING = 'EVENING',
  NIGHT = 'NIGHT',
  FULL_DAY = 'FULL_DAY',
}

export enum LoginStatus {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
}

export enum AssignmentType {
  CASHIER = 'CASHIER',
  WAITER = 'WAITER',
}

@Entity()
export class EmployeeProfile extends BaseEntity {
  @Column({ unique: true })
  employeeId: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  phone: string | null;

  @Column({ type: 'enum', enum: Role })
  role: Role;

  @Column({ type: 'enum', enum: EmployeeStatus, default: EmployeeStatus.ACTIVE })
  status: EmployeeStatus;

  @Column({ type: 'enum', enum: EmploymentType })
  employmentType: EmploymentType;

  @Column({ nullable: true })
  address: string | null;

  @Column({ nullable: true })
  dateOfBirth: Date | null;

  @Column()
  dateOfJoining: Date;

  @Column({ nullable: true })
  baseSalary: number | null;

  @Column({ nullable: true })
  emergencyContact: string | null;

  @Column({ nullable: true })
  documentIds: string | null;
}

@Entity()
export class RolePermission extends BaseEntity {
  @Column()
  role: Role;

  @Column('simple-array')
  permissions: string[];
}

@Entity()
export class Attendance extends BaseEntity {
  @Column()
  employeeId: string;

  @Column()
  attendanceDate: Date;

  @Column({ type: 'enum', enum: AttendanceStatus })
  status: AttendanceStatus;

  @Column({ nullable: true })
  checkIn: Date | null;

  @Column({ nullable: true })
  checkOut: Date | null;

  @Column({ nullable: true })
  hoursWorked: number | null;

  @Column({ nullable: true })
  notes: string | null;

  @Column({ nullable: true })
  markedBy: string | null;
}

@Entity()
export class ShiftSchedule extends BaseEntity {
  @Column()
  employeeId: string;

  @Column()
  shiftDate: Date;

  @Column({ type: 'enum', enum: ShiftType })
  shiftType: ShiftType;

  @Column()
  startTime: Date;

  @Column()
  endTime: Date;

  @Column({ nullable: true })
  assignedBy: string | null;

  @Column({ nullable: true })
  notes: string | null;
}

@Entity()
export class StaffLoginLogout extends BaseEntity {
  @Column()
  employeeId: string;

  @Column({ type: 'enum', enum: LoginStatus })
  action: LoginStatus;

  @Column()
  loginTime: Date;

  @Column({ nullable: true })
  logoutTime: Date | null;

  @Column({ nullable: true })
  ipAddress: string | null;

  @Column({ nullable: true })
  deviceInfo: string | null;
}

@Entity()
export class CashierWaiterAssignment extends BaseEntity {
  @Column()
  employeeId: string;

  @Column({ type: 'enum', enum: AssignmentType })
  assignmentType: AssignmentType;

  @Column()
  assignmentDate: Date;

  @Column({ nullable: true })
  orderIds: string | null;

  @Column({ type: 'numeric', transformer: { from: (v: any) => Number(v), to: (v: any) => v }, default: 0 })
  handledSales: number;

  @Column({ default: true })
  isActive: boolean;
}

@Entity()
export class StaffActivityLog extends BaseEntity {
  @Column()
  employeeId: string;

  @Column()
  action: string;

  @Column({ nullable: true })
  details: string | null;

  @Column('jsonb', { nullable: true })
  metadata: Record<string, any> | null;

  @Column({ nullable: true })
  ipAddress: string | null;
}

@Entity()
export class SalaryPayrollRecord extends BaseEntity {
  @Column()
  employeeId: string;

  @Column()
  payPeriodStart: Date;

  @Column()
  payPeriodEnd: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  baseSalary: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v }, default: 0 })
  allowances: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v }, default: 0 })
  bonuses: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v }, default: 0 })
  deductions: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  netPay: number;

  @Column({ nullable: true })
  paidOn: Date | null;

  @Column({ type: 'enum', enum: ['PENDING', 'PAID', 'CANCELLED'], default: 'PENDING' })
  status: 'PENDING' | 'PAID' | 'CANCELLED';

  @Column({ nullable: true })
  notes: string | null;
}

@Entity()
export class PerformanceReport extends BaseEntity {
  @Column()
  employeeId: string;

  @Column()
  reviewPeriodStart: Date;

  @Column()
  reviewPeriodEnd: Date;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v } })
  rating: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v }, default: 0 })
  salesHandled: number;

  @Column('int', { default: 0 })
  ordersHandled: number;

  @Column('numeric', { transformer: { from: (v: any) => Number(v), to: (v: any) => v }, default: 0 })
  attendanceScore: number;

  @Column({ nullable: true })
  comments: string | null;

  @Column('jsonb', { nullable: true })
  metrics: Record<string, any> | null;

  @Column({ nullable: true })
  reviewedBy: string | null;
}
