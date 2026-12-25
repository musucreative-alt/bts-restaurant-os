import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { KdsService } from './kds.service';
import { UpdateKdsItemStatusDto, KdsQueueDto, NotifyWaiterDto } from './dtos/kds.dto';

@Controller('kds')
export class KdsController {
  constructor(private readonly kds: KdsService) {}

  @Get('queue')
  getQueue(@Query() dto: KdsQueueDto) {
    return this.kds.getQueue(dto);
  }

  @Get('timers')
  getTimers() {
    return this.kds.getTimers();
  }

  @Post('items/:id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateKdsItemStatusDto) {
    return this.kds.updateItemStatus({ ...dto, id });
  }

  @Post('items/:id/start')
  start(@Param('id') id: string) {
    return this.kds.startItem({ id });
  }

  @Post('items/:id/notify')
  notify(@Param('id') id: string, @Body() dto: NotifyWaiterDto) {
    return this.kds.notifyWaiter({ ...dto, id });
  }

  @Post('notifications/:id/acknowledge')
  acknowledge(@Param('id') id: string) {
    return this.kds.acknowledgeNotification(id);
  }
}
