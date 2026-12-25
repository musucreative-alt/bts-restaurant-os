export class EscPosService {
  private readonly width: number;

  constructor(printerWidth: 58 | 80 = 58) {
    this.width = printerWidth === 80 ? 48 : 32;
  }

  private buf(bytes: number[]): Buffer {
    return Buffer.from(bytes);
  }

  init(): Buffer {
    return this.buf([0x1b, 0x40]);
  }

  alignCenter(): Buffer {
    return this.buf([0x1b, 0x61, 0x01]);
  }

  alignLeft(): Buffer {
    return this.buf([0x1b, 0x61, 0x00]);
  }

  alignRight(): Buffer {
    return this.buf([0x1b, 0x61, 0x02]);
  }

  bold(on: boolean): Buffer {
    return this.buf([0x1b, 0x45, on ? 0x01 : 0x00]);
  }

  cut(full = true): Buffer {
    return this.buf([0x1d, 0x56, full ? 0x00 : 0x01]);
  }

  feed(lines = 1): Buffer {
    return Buffer.alloc(lines, 0x0a);
  }

  kickDrawer(pin = 0): Buffer {
    return this.buf([0x1b, 0x70, pin, 0x3c, 0xfa]);
  }

  private padRight(text: string, len: number): string {
    text = text.slice(0, len);
    return text + ' '.repeat(Math.max(0, len - text.length));
  }

  private line(text: string): Buffer {
    return Buffer.from(this.padRight(text, this.width) + '\n');
  }

  private doubleWidth(text: string): Buffer {
    return Buffer.concat([
      this.buf([0x1d, 0x21, 0x20]),
      Buffer.from(text + '\n'),
      this.buf([0x1d, 0x21, 0x00]),
    ]);
  }

  separator(char = '-'): Buffer {
    return this.line(char.repeat(this.width));
  }

  buildReceipt(order: any): Buffer {
    const parts: Buffer[] = [];
    parts.push(this.init());
    parts.push(this.alignCenter());
    parts.push(this.bold(true));
    parts.push(this.doubleWidth('BTS'));
    parts.push(this.bold(false));
    parts.push(this.feed(1));
    parts.push(this.line('GSTIN: 29AAAAA0000A1Z5  |  PAN: AAAAA0000A'));
    parts.push(this.line('123 Main Street, Bengaluru - 560001'));
    parts.push(this.line('Phone: +91 80 0000 0000'));
    parts.push(this.separator('='));
    parts.push(this.alignLeft());
    const taxMode = order.taxMode || 'intra';
    const gstLabel = taxMode === 'intra' ? 'CGST + SGST' : 'IGST';
    parts.push(
      this.line(
        `Invoice: ${order.orderNumber}          ${new Date().toLocaleString('en-IN')}`,
      ),
    );
    if (order.tableId) parts.push(this.line(`Table: ${order.tableId}`));
    if (order.waiterId) parts.push(this.line(`Waiter: ${order.waiterId}`));
    parts.push(this.line(`Type: ${order.type}  ${order.isOffline ? '[OFFLINE]' : ''}`));
    parts.push(this.separator('-'));
    parts.push(
      this.line(this.padRight('ITEM', 14) + this.padRight('QTY', 5) + this.padRight('AMT', 9)),
    );
    for (const item of order.items || []) {
      const name = (item.complimentary ? '* ' : '') + item.name;
      const qtyAmt = `${item.qty}x`;
      const lineAmt = Math.round(
        ((item.unitPriceCents || 0) * (item.qty || 1) - (item.itemDiscountCents || 0)) / 100,
      );
      parts.push(
        this.line(
          this.padRight(name.slice(0, 14), 14) +
            this.padRight(qtyAmt, 5) +
            this.padRight(lineAmt.toString(), 9),
        ),
      );
      if (item.variation) parts.push(this.line('   Var: ' + item.variation));
      if (item.addOns) parts.push(this.line('   Addons: ' + item.addOns));
      if (item.specialInstructions) parts.push(this.line('   Note: ' + item.specialInstructions));
    }
    parts.push(this.separator('-'));
    parts.push(this.alignRight());
    parts.push(this.line(this.padRight('Subtotal', 22) + this.padRight(this.money(order.subtotalCents), 10)));
    if ((order.discountCents || 0) > 0) {
      parts.push(this.line(this.padRight('Discount', 22) + this.padRight('-' + this.money(order.discountCents), 10)));
    }
    parts.push(this.line(this.padRight('Taxable', 22) + this.padRight(this.money(order.taxableCents), 10)));
    if ((order.cgstCents || 0) > 0)
      parts.push(this.line(this.padRight('CGST', 22) + this.padRight(this.money(order.cgstCents), 10)));
    if ((order.sgstCents || 0) > 0)
      parts.push(this.line(this.padRight('SGST', 22) + this.padRight(this.money(order.sgstCents), 10)));
    if ((order.igstCents || 0) > 0)
      parts.push(this.line(this.padRight(gstLabel, 22) + this.padRight(this.money(order.igstCents), 10)));
    parts.push(this.separator('='));
    parts.push(this.bold(true));
    parts.push(this.line(this.padRight('TOTAL', 22) + this.padRight(this.money(order.totalCents), 10)));
    parts.push(this.line(this.padRight('Paid', 22) + this.padRight(this.money(order.paidCents), 10)));
    parts.push(
      this.line(
        this.padRight('Balance', 22) +
          this.padRight(this.money(order.totalCents - (order.paidCents || 0)), 10),
      ),
    );
    parts.push(this.bold(false));
    parts.push(this.alignCenter());
    parts.push(this.feed(1));
    parts.push(this.line('Thank you! Please visit again.'));
    parts.push(this.line('This is a computer-generated invoice.'));
    parts.push(this.feed(2));
    parts.push(this.cut(true));
    return Buffer.concat(parts);
  }

  buildKitchenTicket(orderId: string, items: any[], station?: string): Buffer {
    const parts: Buffer[] = [];
    parts.push(this.init());
    parts.push(this.alignCenter());
    parts.push(this.bold(true));
    parts.push(this.doubleWidth('KITCHEN TICKET'));
    parts.push(this.bold(false));
    parts.push(this.feed(1));
    parts.push(this.alignLeft());
    parts.push(this.line(`Order: ${orderId}`));
    if (station) parts.push(this.line(`Station: ${station}`));
    parts.push(this.line(`Time: ${new Date().toLocaleTimeString('en-IN')}`));
    parts.push(this.separator('='));
    for (const item of items || []) {
      parts.push(this.bold(true));
      parts.push(this.line(`${item.qty}x ${item.name}`));
      parts.push(this.bold(false));
      if (item.variation) parts.push(this.line('  Var: ' + item.variation));
      if (item.addOns) parts.push(this.line('  Addons: ' + item.addOns));
      if (item.specialInstructions) parts.push(this.line('  NOTE: ' + item.specialInstructions));
      parts.push(this.line(''));
    }
    parts.push(this.separator('='));
    parts.push(this.alignCenter());
    parts.push(this.line('Fire when ready.'));
    parts.push(this.feed(2));
    parts.push(this.cut(true));
    return Buffer.concat(parts);
  }

  private money(cents: number): string {
    const sign = cents < 0 ? '-' : '';
    return `${sign}$${(Math.abs(cents || 0) / 100).toFixed(2)}`;
  }
}

export const escPos = new EscPosService(58);
export const escPos80 = new EscPosService(80);
