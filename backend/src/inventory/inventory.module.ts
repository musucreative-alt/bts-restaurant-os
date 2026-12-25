import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { Ingredient } from '../entities/ingredient.entity';
import { StockBatch } from '../entities/stock-batch.entity';
import { StockMovement } from '../entities/stock-movement.entity';
import { StockAdjustment } from '../entities/stock-adjustment.entity';
import { StockTransfer } from '../entities/stock-transfer.entity';
import { WastageSpoilage } from '../entities/wastage-spoilage.entity';
import { PhysicalStockVerification } from '../entities/physical-stock-verification.entity';
import { LowStockNotification } from '../entities/low-stock-notification.entity';
import { Recipe } from '../entities/recipe.entity';
import { RecipeIngredient } from '../entities/recipe-ingredient.entity';
import { ConsumptionRecord } from '../entities/consumption-record.entity';
import { IngredientPriceLog } from '../entities/ingredient-price-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Ingredient,
      StockBatch,
      StockMovement,
      StockAdjustment,
      StockTransfer,
      WastageSpoilage,
      PhysicalStockVerification,
      LowStockNotification,
      Recipe,
      RecipeIngredient,
      ConsumptionRecord,
      IngredientPriceLog,
    ]),
  ],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
