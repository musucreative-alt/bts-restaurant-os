import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { RecipesService } from './recipes.service';
import {
  CreateRecipeDto,
  AddRecipeIngredientDto,
  ComputeRecipeCostDto,
  TrackPriceChangeDto,
  EstimateGrossProfitDto,
  RecordConsumptionDto,
  ActualVsTheoreticalFilter,
} from './recipes.service';

@Controller('recipes')
export class RecipesController {
  constructor(private readonly recipes: RecipesService) {}

  @Post()
  createRecipe(@Body() dto: CreateRecipeDto) {
    return this.recipes.createRecipe(dto);
  }

  @Get()
  listRecipes(@Query('branchId') branchId?: string, @Query('menuItemId') menuItemId?: string) {
    return this.recipes.listRecipes(branchId, menuItemId);
  }

  @Post('ingredients')
  addRecipeIngredient(@Body() dto: AddRecipeIngredientDto) {
    return this.recipes.addRecipeIngredient(dto);
  }

  @Post('cost')
  computeRecipeCost(@Body() dto: ComputeRecipeCostDto) {
    return this.recipes.computeRecipeCost(dto);
  }

  @Get('estimate-gross-profit')
  estimateGrossProfit(
    @Query('menuItemId') menuItemId: string,
    @Query('branchId') branchId: string | null,
    @Query('quantity') quantity?: string,
  ) {
    return this.recipes.estimateGrossProfit({ menuItemId, branchId, quantity: quantity ? Number(quantity) : 1 });
  }

  @Post('price-change')
  trackPriceChange(@Body() dto: TrackPriceChangeDto) {
    return this.recipes.trackPriceChange(dto);
  }

  @Post('consumption')
  recordConsumption(@Body() dto: RecordConsumptionDto) {
    return this.recipes.recordConsumption(dto);
  }

  @Get('actual-vs-theoretical')
  actualVsTheoretical(
    @Query('branchId') branchId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.recipes.actualVsTheoretical({ branchId, startDate, endDate });
  }
}
