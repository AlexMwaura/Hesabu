// Shapes returned by the Hesabu server's owner API (/api/owner/v1). Money in cents.

export type Branch = { id: string; name: string; code: string; mpesaShortCode?: string; stkEnabled: boolean };

export type DailySummary = {
  branchId: string;
  date: string;
  sales: { count: number; grossCents: number; refundsCents: number; netCents: number; taxCents: number };
  paymentsByMethod: Record<string, number>;
  mpesa: { verifiedCents: number; pendingCents: number; problemCount: number; unclaimedCents: number };
  deniOutstandingCents: number;
  lowStock: { productCode: string; name: string; onHand: number; reorderLevel: number }[];
  shifts: { tillId: string; cashierName: string; closedAt: string; varianceCents: number; salesTotalCents: number }[];
  lastHubEventAt?: string;
  hubLastSeenAt?: string;
};

export type SaleListItem = {
  id: string;
  receiptType: "S" | "R";
  tradeInvoiceNo: string;
  signedAt: string;
  tillId?: string;
  cashierName?: string;
  totalCents: number;
  taxCents: number;
  payments: { method: string; amountCents: number; mpesaCode?: string; mpesaStatus?: string }[];
};

export type DeniCustomer = {
  id: string;
  name: string;
  phone?: string;
  balanceCents: number;
  creditLimitCents: number;
  updatedAt: string;
};

export type TaxType = "A" | "B" | "C" | "D" | "E";

export type Product = {
  code: string;
  itemClassCode: string;
  name: string;
  barcode?: string;
  priceCents: number;
  taxType: TaxType;
  isService: boolean;
  qtyUnitCode: string;
  pkgUnitCode: string;
  reorderLevelMilli: number;
  active: boolean;
  version: number;
};
