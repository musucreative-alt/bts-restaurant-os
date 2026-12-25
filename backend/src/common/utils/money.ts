/* All money is stored/transacted in integer cents to avoid float rounding. */

export type Cents = number;

export function toCents(dollars: number): Cents {
  return Math.round(dollars * 100);
}

export function toDollars(cents: Cents): number {
  return cents / 100;
}

export function sumCents(values: Cents[]): Cents {
  return values.reduce((acc, v) => acc + (v || 0), 0);
}

export function formatMoney(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}$${(abs / 100).toFixed(2)}`;
}
