import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecipesService } from './recipes.service';
import { RecipesController } from './recipes.controller';
import { Recipe } from '../entities/recipe.entity';
import { RecipeIngredient } from '../entities/recipe-ingredient.entity';
import { Ingredient } from '../entities/ingredient.entity';
import { RecipeCostSnapshot } from '../entities/recipe-cost-snapshot.entity';
import { IngredientPriceLog } from '../entities/ingredient-price-log.entity';
import { ConsumptionRecord } from '../entities/consumption-record.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Recipe,
      RecipeIngredient,
      Ingredient,
      RecipeCostSnapshot,
      IngredientPriceLog,
      ConsumptionRecord,
    ]),
  ],
  controllers: [RecipesController],
  providers: [RecipesService],
  exports: [RecipesService],
})
export class RecipesModule {}
