import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto, FeedbackResponseDto, FeedbackStatsDto } from './feedback.dto';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Permissions } from '../common/decorators/permissions.decorator';

@ApiTags('feedback')
@ApiBearerAuth()
@Controller('api/v1/feedback')
@UseGuards(RolesGuard, PermissionsGuard)
export class FeedbackController {
  constructor(private readonly service: FeedbackService) {}

  @Post()
  @Roles('admin', 'owner', 'manager', 'cashier', 'waiter', 'customer')
  @Permissions('feedback:write')
  create(@Body() dto: CreateFeedbackDto): Promise<FeedbackResponseDto> {
    return this.service.create(dto);
  }

  @Get()
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('feedback:read')
  getAll(
    @Query('sentiment') sentiment?: string,
    @Query('rating') rating?: number,
    @Query('category') category?: string,
    @Query('isPublic') isPublic?: boolean,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.service.getAll({
      sentiment: sentiment as any,
      rating,
      category: category as any,
      isPublic,
      limit,
      offset,
    });
  }

  @Get('stats')
  @Roles('admin', 'owner', 'manager', 'accountant')
  @Permissions('feedback:read')
  getStats(): Promise<FeedbackStatsDto> {
    return this.service.getStats();
  }
}
