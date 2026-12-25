import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { PDFDocument } from 'pdfkit';
import { Invoice } from '../entities/invoice.entity';
import { InvoiceSetting } from '../entities/invoiceSetting.entity';
import { Order } from '../entities/order.entity';
import { ConfigService } from '@nestjs/config';
import { WhatsAppService } from '../whatsapp/whatsapp.service';

@Injectable()
export class InvoicesService {
  constructor(
    @InjectRepository(Invoice)
    private readonly invoiceRepo: Repository<Invoice>,
    @InjectRepository(InvoiceSetting)
    private readonly settingRepo: Repository<InvoiceSetting>,
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    private readonly config: ConfigService,
    private readonly whatsApp: WhatsAppService,
  ) {}

  async getSettings() {
    const s = await this.settingRepo.findOne({ where: { id: '1' } });
    if (!s) {
      const def = this.settingRepo.create({
        id: '1',
        prefix: 'INV',
        padding: 4,
        nextNumber: 1,
      });
      await this.settingRepo.save(def);
      return def;
    }
    return s;
  }

  async updateSettings(dto: any) {
    const s = await this.getSettings();
    s.prefix = dto.prefix ?? s.prefix;
    s.padding = dto.padding ?? s.padding;
    s.nextNumber = dto.nextNumber ?? s.nextNumber;
    return this.settingRepo.save(s);
  }

  private async invoiceNumber(): Promise<string> {
    const s = await this.settingRepo.findOne({ where: { id: '1' } });
    if (!s) return 'INV-1';
    const n = String(s.nextNumber).padStart(s.padding, '0');
    return `${s.prefix}-${n}`;
  }

  private async nextInvoiceNumber() {
    await this.settingRepo.increment({ id: '1' }, 'nextNumber', 1);
  }

  async generateInvoice(orderId: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId },
      relations: ['branch'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    if (order.invoiceGenerated && order.invoiceNumber) {
      const inv = await this.invoiceRepo.findOne({ where: { orderId } });
      return { invoice: inv, pdfPath: inv?.pdfPath ?? null, already: true };
    }

    const number = await this.invoiceNumber();
    await this.nextInvoiceNumber();

    const dir = path.resolve(process.cwd(), 'invoices');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const filePath = path.join(dir, `invoice_${number}.pdf`);

    const cgstRate = Number(this.config.get<string>('CGST_RATE') ?? 9) / 2;
    const sgstRate = Number(this.config.get<string>('SGST_RATE') ?? 9) / 2;

    await new Promise<void>((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);
      doc.on('error', reject);
      stream.on('finish', () => resolve());
      doc.fontSize(20).fillColor('#7B2CBF').text('TAX INVOICE', 50, 40, { align: 'right' });
      doc.fontSize(13).fillColor('#1A1A2E').text(order.branch?.name ?? 'BTS', 50, 52);
      doc.fontSize(9).fillColor('#7B2CBF').text(`GSTIN: ${order.branch?.gstNumber ?? 'N/A'}`, 50, 68);
      doc.fontSize(10).fillColor('#1A1A2E').text(`Invoice No: ${number}`, 50, 102);
      doc.text(`Date: ${new Date().toLocaleDateString()}`, 50, 114);
      doc.text(`Order: ${order.orderNumber}`, 50, 126);
      doc.text(`Payment: ${order.paymentMode} / ${order.paymentStatus}`, 50, 138);
      doc.fontSize(10).text('Bill To:', 50, 158);
      doc.text(order.customerName || 'Walk-in Customer', 50, 170);
      doc.text(order.customerPhone || '', 50, 182);
      doc.text(order.deliveryAddress || '', 50, 194);
      let y = 220;
      const tx = 50;
      doc.fontSize(9).text('#', tx, y, { width: 20 });
      doc.text('Item', tx + 25, y, { width: 170 });
      doc.text('Qty', tx + 200, y, { width: 30 });
      doc.text('Rate', tx + 235, y, { width: 60 });
      doc.text('CGST', tx + 300, y, { width: 45 });
      doc.text('SGST', tx + 350, y, { width: 45 });
      doc.text('Amount', tx + 400, y, { width: 70 }, { align: 'right' });
      doc.moveTo(tx, y + 12).lineTo(550, y + 12).stroke();
      y += 28;
      let sub = 0, tcg = 0, tsg = 0;
      for (const it of (order as any).items ?? []) {
        const amt = Number(it.price) * it.quantity;
        const cg = Math.round((amt * cgstRate) / 100 * 100) / 100;
        const sg = Math.round((amt * sgstRate) / 100 * 100) / 100;
        sub += amt; tcg += cg; tsg += sg;
        doc.fontSize(8).text(String(it.name), tx + 25, y, { width: 170 });
        doc.text(String(it.quantity), tx + 200, y, { width: 30 });
        doc.text(Number(it.price).toFixed(2), tx + 235, y, { width: 60 });
        doc.text(cg.toFixed(2), tx + 300, y, { width: 45 });
        doc.text(sg.toFixed(2), tx + 350, y, { width: 45 });
        doc.text(amt.toFixed(2), tx + 400, y, { width: 70 }, { align: 'right' });
        y += 20;
      }
      const grand = Math.round((sub + tcg + tsg + Number(order.deliveryCharge)) * 100) / 100;
      doc.fontSize(10).font('Helvetica-Bold').text('Grand Total', 400, y, { width: 100 }, { align: 'right' });
      doc.text(grand.toFixed(2), 470, y, { width: 80 }, { align: 'right' });

      // BTS Watermark - diagonal across the page
      doc.save();
      doc.translate(300, 400);
      doc.rotate(-25);
      doc.fontSize(60).fillColor('#7B2CBF').opacity(0.08).text('BTS', 0, 0);
      doc.fontSize(60).fillColor('#7B2CBF').opacity(0.08).text('BTS', 200, 150);
      doc.fontSize(60).fillColor('#7B2CBF').opacity(0.08).text('BTS', -200, -150);
      doc.restore();

      doc.end();
    });

    const gstAmt = Math.round((Number(order.subtotal) * Number(this.config.get<string>('CGST_RATE') ?? 9)) / 100 * 100) / 100;
    const inv = this.invoiceRepo.create({
      orderId,
      invoiceNumber: number,
      gstNumber: order.branch?.gstNumber ?? null,
      pdfPath: filePath,
    });
    await this.invoiceRepo.save(inv);
    order.invoiceNumber = number;
    order.invoiceGenerated = true;
    await this.orderRepo.save(order);

    // Send WhatsApp invoice to customer
    if (order.customerPhone) {
      try {
        await this.whatsApp.sendInvoice(order, order.customerPhone, filePath);
        inv.whatsappSent = true;
        inv.whatsappSentAt = new Date();
        await this.invoiceRepo.save(inv);
      } catch (err: any) {
        console.error('[WhatsApp] Failed to send invoice:', err.message);
      }
    }

    return { invoice: inv, pdfPath: filePath };
  }

  async getInvoice(orderId: string) {
    return this.invoiceRepo.findOne({ where: { orderId } });
  }

  async getInvoicePdf(orderId: string) {
    const inv = await this.invoiceRepo.findOne({ where: { orderId } });
    if (!inv || !inv.pdfPath || !fs.existsSync(inv.pdfPath)) {
      throw new NotFoundException('Invoice PDF not found');
    }
    return { pdfPath: inv.pdfPath };
  }
}
