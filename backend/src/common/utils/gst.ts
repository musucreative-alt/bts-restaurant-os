import type { TaxMode } from '../enums/tax-mode.enum';

export interface GstBreakdown {
  taxableCents: number;
  cgstCents: number;
  sgstCents: number;
  igstCents: number;
  totalTaxCents: number;
  totalCents: number;
}

/* Compute CGST/SGST/IGST for India GST invoices.
 * intra-state: taxable * rate split equally into CGST + SGST.
 * inter-state: taxable * rate as IGST. */
export function computeGst(
  taxableCents: number,
  gstRatePercent: number,
  taxMode: TaxMode = 'intra',
): GstBreakdown {
  const rate = gstRatePercent / 100;
  let cgstCents = 0;
  let sgstCents = 0;
  let igstCents = 0;

  if (taxMode === 'intra') {
    const half = rate / 2;
    cgstCents = Math.round(taxableCents * half);
    sgstCents = Math.round(taxableCents * half);
  } else {
    igstCents = Math.round(taxableCents * rate);
  }

  const totalTaxCents = cgstCents + sgstCents + igstCents;
  return {
    taxableCents,
    cgstCents,
    sgstCents,
    igstCents,
    totalTaxCents,
    totalCents: taxableCents + totalTaxCents,
  };
}
