import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Restaurant } from '../entities/restaurant.entity';
import { User } from '../entities/user.entity';
import { TenantClaims } from '../tenant/decorators/tenant.decorator';
import { RestaurantDto } from './dto/restaurant.dto';

@Injectable()
export class RestaurantsService {
  constructor(
    @InjectRepository(Restaurant)
    private readonly restaurants: Repository<Restaurant>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async list(tenant: TenantClaims): Promise<Restaurant[]> {
    const qb = this.restaurants.createQueryBuilder('r');
    if (tenant.role === 'SUPER_ADMIN') {
      return qb.getMany();
    }
    if (tenant.role === 'RESTAURANT_OWNER') {
      if (!tenant.restaurantId) return [];
      qb.andWhere('r.id = :id', { id: tenant.restaurantId });
      return qb.getMany();
    }
    return [];
  }

  async getByTenant(tenant: TenantClaims, id: string): Promise<Restaurant> {
    const restaurant = await this.restaurants.findOneBy({ id });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    if (
      tenant.role !== 'SUPER_ADMIN' &&
      tenant.role !== 'RESTAURANT_OWNER'
    ) {
      throw new ForbiddenException('Insufficient role');
    }
    if (tenant.role === 'RESTAURANT_OWNER' && restaurant.id !== tenant.restaurantId) {
      throw new ForbiddenException('Restaurant not in scope');
    }
    return restaurant;
  }

  async create(tenant: TenantClaims, dto: RestaurantDto): Promise<Restaurant> {
    if (tenant.role !== 'SUPER_ADMIN' && tenant.role !== 'RESTAURANT_OWNER') {
      throw new ForbiddenException('Insufficient role');
    }
    const restaurant = this.restaurants.create({
      name: dto.name,
      subdomain: dto.subdomain ?? null,
      isActive: true,
    });
    const saved = await this.restaurants.save(restaurant);

    if (tenant.role === 'RESTAURANT_OWNER') {
      await this.users.update({ id: tenant.userId }, { restaurantId: saved.id });
    }
    return saved;
  }

  async updateByTenant(
    tenant: TenantClaims,
    id: string,
    dto: RestaurantDto,
  ): Promise<Restaurant> {
    const restaurant = await this.getByTenant(tenant, id);
    if (dto.name !== undefined) restaurant.name = dto.name;
    if (dto.subdomain !== undefined) restaurant.subdomain = dto.subdomain ?? null;
    return this.restaurants.save(restaurant);
  }
}
