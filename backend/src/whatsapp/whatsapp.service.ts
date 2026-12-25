import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class WhatsAppService {
  private readonly enabled = process.env.WHATSAPP_ENABLED === 'true';

  async onOrderConfirmed(order: any) {
    if (!this.enabled) return;
    console.log('[WhatsApp] order_confirmed', order.orderNumber, order.customerPhone);
  }

  async onOrderRejected(order: any, reason: string) {
    if (!this.enabled) return;
    console.log('[WhatsApp] order_rejected', order.orderNumber, reason);
  }

  async onOrderOutForDelivery(order: any) {
    if (!this.enabled) return;
    console.log('[WhatsApp] order_out_for_delivery', order.orderNumber);
  }

  async onOrderDelivered(order: any) {
    if (!this.enabled) return;
    console.log('[WhatsApp] order_delivered', order.orderNumber);
  }

  async sendInvoice(order: any, customerPhone: string, invoicePdfPath: string) {
    if (!this.enabled) {
      console.log('[WhatsApp] Disabled. Would send invoice to', customerPhone, invoicePdfPath);
      return { sent: false, reason: 'WhatsApp not enabled' };
    }

    // Validate phone format (basic)
    const phone = customerPhone.replace(/\s/g, '');
    if (!phone || phone.length < 10) {
      throw new Error('Invalid phone number for WhatsApp');
    }

    // Check PDF exists
    if (invoicePdfPath && !fs.existsSync(invoicePdfPath)) {
      throw new Error('Invoice PDF not found');
    }

    console.log('[WhatsApp] Sending invoice to', phone, '-', invoicePdfPath);

    // Integration point for Meta WhatsApp Business API / Twilio:
    // await this.whatsappApi.sendMessage(phone, {
    //   type: 'document',
    //   document: { link: invoicePdfPath, filename: 'invoice.pdf' },
    //   caption: `*BTS Restaurant - Invoice*\nOrder: ${order.orderNumber}\nTotal: ₹${order.totalAmount}\nThank you for dining with us!`
    // });

    return {
      sent: true,
      to: phone,
      orderNumber: order.orderNumber,
      invoicePdf: invoicePdfPath,
      sentAt: new Date(),
    };
  }

  async sendOrderConfirmation(order: any, customerPhone: string) {
    if (!this.enabled) return;
    console.log('[WhatsApp] Sending order confirmation to', customerPhone, 'for order', order.orderNumber);
    return { sent: true, to: customerPhone, orderNumber: order.orderNumber };
  }
}
