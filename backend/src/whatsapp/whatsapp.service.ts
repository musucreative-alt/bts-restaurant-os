import { Injectable } from '@nestjs/common';

@Injectable()
export class WhatsAppService {
  private readonly enabled = process.env.WHATSAPP_ENABLED === 'true';

  async onOrderConfirmed(order: any) {
    if (!this.enabled) return;
    // Hook for approved WhatsApp provider integration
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
}
