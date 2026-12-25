export interface PrintJob {
  id: string;
  printerType: 'receipt' | 'kitchen' | 'cash-drawer' | 'customer-display';
  path: string;
  bytes?: number;
  createdAt: Date;
}

export interface ReceiptPrinter {
  printReceipt(order: any, options?: { copies?: number; force?: boolean }): Promise<PrintJob>;
  printKitchenTicket(
    orderId: string,
    items: any[],
    station?: string,
  ): Promise<PrintJob>;
  openCashDrawer(sessionId: string, reason?: string): Promise<void>;
  showCustomerDisplay(orderId: string, payload: any): Promise<void>;
  listJobs(): PrintJob[];
}
