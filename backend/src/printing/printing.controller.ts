import { Controller, Get, Param } from '@nestjs/common';
import { PrintingService } from './printing.service';

@Controller('printing')
export class PrinterController {
  constructor(private readonly printing: PrintingService) {}

  @Get('jobs')
  listJobs() {
    return this.printing.listJobs();
  }

  @Get('jobs/:id')
  getJob(@Param('id') id: string) {
    return this.printing.getJob(id);
  }
}
