import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '../entities/user.entity';
import { Branch } from '../entities/branch.entity';
import { TenantClaims } from '../tenant/decorators/tenant.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  branchId: string | null;
  branch?: Branch;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email }, relations: ['branch'] });
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id }, relations: ['branch'] });
  }

  async toSafe(user: User): Promise<SafeUser> {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      branchId: user.branchId ?? null,
      branch: user.branch ?? undefined,
    };
  }

  async create(dto: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    role: UserRole;
    branchId?: string;
    restaurantId?: string;
    branchIds?: string[];
  }): Promise<User> {
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    let branch: Branch | null = null;
    if (dto.branchId) {
      branch = await this.branchRepo.findOne({ where: { id: dto.branchId } });
      if (!branch) {
        throw new NotFoundException('Branch not found');
      }
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create();
    Object.assign(user, {
      email: dto.email,
      passwordHash,
      name: dto.name,
      phone: dto.phone ?? null,
      role: dto.role,
      branch,
      branchId: dto.branchId ?? null,
      restaurantId: dto.restaurantId ?? null,
      branchIds: dto.branchIds ?? [],
    });
    return this.userRepo.save(user);
  }

  async validatePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async list(filters?: { role?: UserRole; branchId?: string }): Promise<User[]> {
    const where: any = {};
    if (filters?.role) where.role = filters.role;
    if (filters?.branchId) where.branchId = filters.branchId;
    return this.userRepo.find({ where, relations: ['branch'] });
  }

  async updateBranch(id: string, branchId: string | null): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');
    user.branchId = branchId ?? user.branchId;
    return this.userRepo.save(user);
  }

  async listByTenant(tenant: TenantClaims): Promise<User[]> {
    if (tenant.role === 'SUPER_ADMIN') {
      return this.userRepo.find({ relations: ['branch'] });
    }
    if (tenant.role === 'RESTAURANT_OWNER') {
      if (!tenant.restaurantId) return [];
      return this.userRepo.find({
        where: { restaurantId: tenant.restaurantId },
        relations: ['branch'],
      });
    }
    const branchIds = tenant.branchIds?.length ? tenant.branchIds : [];
    if (!branchIds.length) return [];
    return this.userRepo
      .createQueryBuilder('u')
      .where('u.branchId = ANY(:bids)', { bids: branchIds })
      .getMany();
  }

  async getByTenant(tenant: TenantClaims, id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');
    this.ensureScope(tenant, user);
    return user;
  }

  async updateByTenant(
    tenant: TenantClaims,
    id: string,
    dto: UpdateUserDto,
  ): Promise<User> {
    const user = await this.getByTenant(tenant, id);
    const updates: Partial<User> & { password?: string } = { ...dto };
    if (dto.password) {
      updates.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    delete updates.password;
    Object.assign(user, updates);
    return this.userRepo.save(user);
  }

  async softDelete(id: string): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('User not found');
    user.isActive = false;
    await this.userRepo.save(user);
  }

  private ensureScope(tenant: TenantClaims, user: User): void {
    if (tenant.role === 'SUPER_ADMIN') return;
    if (tenant.role === 'RESTAURANT_OWNER') {
      if (user.restaurantId !== tenant.restaurantId) {
        throw new ForbiddenException('User not in your restaurant');
      }
      return;
    }
    const branchIds = tenant.branchIds?.length ? tenant.branchIds : [];
    if (user.branchId && !branchIds.includes(user.branchId)) {
      throw new ForbiddenException('User not in your permitted branches');
    }
  }
}
