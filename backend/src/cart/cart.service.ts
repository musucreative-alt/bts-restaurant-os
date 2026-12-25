import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../entities/cart.entity';
import { CartItem } from '../entities/cartItem.entity';
import { MenuItem } from '../entities/menuItem.entity';

export class AddCartItemDto {
  menuItemId: string;
  quantity: number;
}

export class UpdateCartItemDto {
  quantity: number;
}

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) private readonly cartRepo: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepo: Repository<CartItem>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  async getOrCreate(userId?: string, sessionId?: string, branchId?: string) {
    let cart: Cart | null = null;
    if (userId) {
      cart = await this.cartRepo.findOne({
        where: { userId },
        relations: ['items'],
      });
    } else if (sessionId) {
      cart = await this.cartRepo.findOne({
        where: { sessionId },
        relations: ['items'],
      });
    }
    if (!cart) {
      cart = this.cartRepo.create({
        userId: userId ?? null,
        sessionId: sessionId ?? null,
        branchId: branchId ?? null,
      });
      cart = await this.cartRepo.save(cart);
    }
    return this.cartRepo.findOne({ where: { id: cart.id }, relations: ['items'] });
  }

  async getItems(cartId: string) {
    return this.cartItemRepo.find({ where: { cartId } });
  }

  async addItem(cartId: string, dto: AddCartItemDto) {
    const cart = await this.cartRepo.findOne({ where: { id: cartId } });
    if (!cart) throw new NotFoundException('Cart not found');
    const item = await this.menuItemRepo.findOne({ where: { id: dto.menuItemId } });
    if (!item) throw new NotFoundException('Menu item not found');
    if (!item.isActive) throw new BadRequestException('Item is not available');

    const existing = await this.cartItemRepo.findOne({
      where: { cartId, menuItemId: item.id },
    });
    if (existing) {
      existing.quantity += dto.quantity ?? 1;
      return this.cartItemRepo.save(existing);
    }
    const cartItem = this.cartItemRepo.create({
      cartId,
      menuItemId: item.id,
      name: item.name,
      price: item.price,
      quantity: dto.quantity ?? 1,
      gstRate: item.gstRate ?? 5,
    });
    return this.cartItemRepo.save(cartItem);
  }

  async updateItem(cartId: string, itemId: string, dto: UpdateCartItemDto) {
    const cartItem = await this.cartItemRepo.findOne({ where: { id: itemId, cartId } });
    if (!cartItem) throw new NotFoundException('Cart item not found');
    cartItem.quantity = dto.quantity;
    return this.cartItemRepo.save(cartItem);
  }

  async removeItem(cartId: string, itemId: string) {
    const cartItem = await this.cartItemRepo.findOne({ where: { id: itemId, cartId } });
    if (!cartItem) throw new NotFoundException('Cart item not found');
    await this.cartItemRepo.remove(cartItem);
    return { deleted: true };
  }

  async clear(cartId: string) {
    await this.cartItemRepo.delete({ cartId });
    return { cleared: true };
  }

  async totals(cartId: string) {
    const cart = await this.cartRepo.findOne({ where: { id: cartId }, relations: ['items'] });
    if (!cart) throw new NotFoundException('Cart not found');
    let subtotal = 0;
    let gst = 0;
    for (const it of cart.items ?? []) {
      subtotal += Number(it.price) * it.quantity;
      gst += (Number(it.price) * it.quantity * Number(it.gstRate)) / 100;
    }
    return { subtotal, gst, total: subtotal + gst, itemCount: cart.items?.length ?? 0 };
  }
}
