import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { ReceiptPrinter, PrintJob } from './receipt-printer.interface';
import { EscPosService, escPos, escPos80 } from './escpos.service';

const PRINT_DIR = path.join(process.cwd(), 'prints');

@Injectable()
export class PrintingService implements ReceiptPrinter {
  private jobs: PrintJob[] = [];

  constructor(private readonly escPos: EscPosService) {
    fs.mkdirSync(PRINT_DIR, { recursive: true });
  }

  private persist(name: string, data: Buffer): PrintJob {
    const id = randomUUID();
    const createdAt = new Date();
    const filePath = path.join(PRINT_DIR, name);
    fs.writeFileSync(filePath, data);
    const job: PrintJob = {
      id,
      printerType: 'receipt',
      path: filePath,
      bytes: data.length,
      createdAt,
    };
    this.jobs.push(job);
    console.log(`[PRINT] ${job.printerType} -> ${filePath} (${data.length} bytes)`);
    return job;
  }

  private printerForWidth(width: 58 | 80): EscPosService {
    return width === 80 ? escPos80 : escPos;
  }

  async printReceipt(order: any, options?: { copies?: number; force?: boolean }): Promise<PrintJob> {
    const width = order.printerWidth || 58;
    const printer = this.printerForWidth(width);
    const buffer = printer.buildReceipt(order);
    const suffix = options?.force ? '-reprint' : '';
    const name = `receipt-${order.orderNumber || order.id}${suffix}-${Date.now()}.esc`;
    const job = this.persist(name, buffer);
    job.printerType = 'receipt';
    return job;
  }

  async printKitchenTicket(orderId: string, items: any[], station?: string): Promise<PrintJob> {
    const buffer = escPos.buildKitchenTicket(orderId, items, station);
    const name = `kitchen-${orderId}-${station || 'all'}-${Date.now()}.esc`;
    const job = this.persist(name, buffer);
    job.printerType = 'kitchen';
    return job;
  }

  async openCashDrawer(sessionId: string, reason?: string): Promise<void> {
    const buffer = escPos.kickDrawer(0);
    const name = `cash-drawer-${sessionId}-${Date.now()}.esc`;
    this.persist(name, buffer);
    console.log(`[CASH DRAWER] kick for session ${sessionId} (${reason ?? 'print trigger'})`);
  }

  async showCustomerDisplay(orderId: string, payload: any): Promise<void> {
    const filePath = path.join(PRINT_DIR, `display-${orderId}-${Date.now()}.json`);
    fs.writeFileSync(
      filePath,
      JSON.stringify({ orderId, ...payload, at: new Date().toISOString() }, null, 2),
    );
    console.log(`[CUSTOMER DISPLAY] ${filePath}`);
  }

  listJobs(): PrintJob[] {
    return [...this.jobs].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getJob(id: string): PrintJob {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) {
      throw new NotFoundException('Print job not found');
    }
    return job;
  }
}
