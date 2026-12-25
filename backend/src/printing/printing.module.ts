import { Module } from '@nestjs/common';
import { PrintingService } from './printing.service';
import { EscPosService } from './escpos.service';
import { PrinterController } from './printing.controller';

@Module({
  providers: [PrintingService, { provide: EscPosService, useClass: EscPosService }],
  controllers: [PrinterController],
  exports: [PrintingService],
})
export class PrintingModule {}
