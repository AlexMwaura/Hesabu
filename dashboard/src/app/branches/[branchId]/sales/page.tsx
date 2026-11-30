import { DateNav } from "@/components/DateNav";
import { Empty, Status } from "@/components/ui";
import { ownerApi } from "@/lib/api";
import { clock, dateParam, kes, longDate, METHOD_LABELS, nairobiToday } from "@/lib/format";
import type { SaleListItem } from "@/lib/types";

function mpesaStatus(status?: string) {
  switch (status) {
    case undefined: return null;
    case "VERIFIED": return <Status tone="good">Confirmed</Status>;
    case "PENDING": return <Status tone="warning">Waiting</Status>;
    case "AMOUNT_SHORT": return <Status tone="critical">Paid less</Status>;
    case "WRONG_TILL": return <Status tone="critical">Other till</Status>;
    case "CODE_ALREADY_USED": return <Status tone="critical">Code reused</Status>;
    default: return <Status tone="serious">{status}</Status>;
  }
}

export default async function ReceiptsPage({
  params,
  searchParams,
}: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { branchId } = await params;
  const date = dateParam((await searchParams).date);
  const today = nairobiToday();
  const sales = await ownerApi<SaleListItem[]>(`/branches/${branchId}/sales?date=${date}`);
  const net = sales.reduce((sum, s) => sum + (s.receiptType === "S" ? s.totalCents : -s.totalCents), 0);

  return (
    <main>
      <div className="page-head">
        <div>
          <h1>Receipts</h1>
          <p className="secondary">
            {longDate(date)} · {sales.length} {sales.length === 1 ? "receipt" : "receipts"} · net {kes(net)}
          </p>
        </div>
        <DateNav date={date} path={`/branches/${branchId}/sales`} today={today} />
      </div>
      <section className="card">
        {sales.length === 0 ? (
          <Empty>No receipts on this day.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Time</th><th>Invoice</th><th>Cashier</th><th>Paid by</th><th className="r">Total</th></tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id}>
                    <td className="num">{clock(s.signedAt)}</td>
                    <td>
                      <span className="num">{s.tradeInvoiceNo}</span>
                      {s.receiptType === "R" ? <> <span className="chip">Credit note</span></> : null}
                    </td>
                    <td>{s.cashierName ?? "—"} {s.tillId ? <span className="muted">· {s.tillId}</span> : null}</td>
                    <td>
                      <div className="chips">
                        {s.payments.map((p, i) => (
                          <span key={i} className="chips">
                            <span className="chip">{METHOD_LABELS[p.method] ?? p.method}</span>
                            {mpesaStatus(p.mpesaStatus)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="r num">{s.receiptType === "R" ? kes(-s.totalCents) : kes(s.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
