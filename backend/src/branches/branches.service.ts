import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Branch } from '../entities/branch.entity';
import { BranchStatus } from '../entities/branch.entity';

export class CreateBranchDto {
  name: string;
  restaurantId?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstNumber?: string;
}

@Injectable()
export class BranchesService {
  constructor(
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
  ) {}

  findAll(onlineOnly = false) {
    return this.branchRepo.find({
      where: onlineOnly
        ? { isOnlineOrderingEnabled: true, status: BranchStatus.ACTIVE }
        : undefined,
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string) {
    const branch = await this.branchRepo.findOne({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }
    return branch;
  }

  async create(dto: CreateBranchDto) {
    const branch = this.branchRepo.create();
    Object.assign(branch, {
      restaurantId: dto.restaurantId,
      name: dto.name,
      address: dto.address ?? null,
      phone: dto.phone ?? null,
      email: dto.email ?? null,
      gstNumber: dto.gstNumber ?? null,
      status: BranchStatus.ACTIVE,
      isOnlineOrderingEnabled: true,
      isQrOrderingEnabled: true,
    });
    return this.branchRepo.save(branch);
  }
}
