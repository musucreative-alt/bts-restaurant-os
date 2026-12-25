import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './cart.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async cart(
    @Query('sessionId') sessionId?: string,
    @Query('branchId') branchId?: string,
    @CurrentUser() user?: any,
  ) {
    const c = await this.cartService.getOrCreate(user?.id, sessionId, branchId);
    if (!c) throw new BadRequestException('Unable to load cart');
    const totals = await this.cartService.totals(c.id);
    return { cart: c, totals };
  }

  @Post('items')
  @UseGuards(JwtAuthGuard)
  addItem(@CurrentUser() user: any, @Query('sessionId') sessionId: string, @Body() dto: AddCartItemDto) {
    const c = await this.cartService.getOrCreate(user.id, sessionId);
    if (!c) throw new BadRequestException('Unable to load cart');
    return this.cartService.addItem(c.id, dto);
  }

  @Patch('items/:id')
  updateItem(@Param('id') id: string, @Query('cartId') cartId: string, @Body() dto: UpdateCartItemDto) {
    return this.cartService.updateItem(cartId, id, dto);
  }

  @Delete('items/:id')
  removeItem(@Param('id') id: string, @Query('cartId') cartId: string) {
    return this.cartService.removeItem(cartId, id);
  }

  @Delete()
  clear(@Query('cartId') cartId: string) {
    return this.cartService.clear(cartId);
  }
}
