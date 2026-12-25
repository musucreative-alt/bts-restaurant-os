import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import {
  ReceiveStockDto,
  AdjustStockDto,
  TransferStockDto,
  WastageDto,
  VerifyStockDto,
  InsufficientStockError,
} from './inventory.service';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('stock')
  stock(@Query('branchId') branchId: string, @Query('ingredientId') ingredientId: string, @Query('batchNo') batchNo?: string) {
    if (!branchId || !ingredientId) throw new BadRequestException('branchId and ingredientId are required');
    return this.inventory.currentStock(branchId, ingredientId, batchNo);
  }

  @Post('receive')
  receive(@Body() dto: ReceiveStockDto) {
    return this.inventory.receiveStock(dto);
  }

  @Post('adjust')
  adjust(@Body() dto: AdjustStockDto) {
    return this.inventory.adjustStock(dto);
  }

  @Post('transfer')
  transfer(@Body() dto: TransferStockDto) {
    return this.inventory.transferStock(dto);
  }

  @Post('wastage')
  wastage(@Body() dto: WastageDto) {
    return this.inventory.recordWastage(dto);
  }

  @Post('verify')
  verify(@Body() dto: VerifyStockDto) {
    return this.inventory.verifyStock(dto);
  }

  @Get('low-stock')
  lowStock(@Query('branchId') branchId?: string) {
    return this.inventory.checkLowStock(branchId);
  }

  @Post('orders/deduct')
  async deduct(@Body() body: { orderId: string; orderNumber: string; branchId: string; items: any[] }) {
    try {
      return await this.inventory.deductForOrder({
        id: body.orderId,
        orderNumber: body.orderNumber,
        branchId: body.branchId,
        items: body.items,
      });
    } catch (err) {
      if (err instanceof InsufficientStockError) {
        throw new BadRequestException({ message: err.message, missing: err.missing });
      }
      throw err;
    }
  }
}
