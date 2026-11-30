import Link from "next/link";
import { DateNav } from "@/components/DateNav";
import { Empty, Meter, StatTile, Status } from "@/components/ui";
import { ownerApi } from "@/lib/api";
import { ago, clock, dateParam, kes, kesShort, longDate, METHOD_LABELS, minutesSince, nairobiToday, percent, qty } from "@/lib/format";
import type { DailySummary } from "@/lib/types";

export default async function TodayPage({
  params,
  searchParams,
}: {
  params: Promise<{ branchId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { branchId } = await params;
  const date = dateParam((await searchParams).date);
  const today = nairobiToday();
  const s = await ownerApi<DailySummary>(`/branches/${branchId}/summary?date=${date}`);

  const mpesaTotal = s.mpesa.verifiedCents + s.mpesa.pendingCents;
  const methods = Object.entries(s.paymentsByMethod).sort((a, b) => b[1] - a[1]);
  const paidTotal = methods.reduce((sum, [, cents]) => sum + cents, 0);
  // Hubs sync every few seconds; 15 minutes of silence means the hub is off or the shop has no internet.
  const offline = s.hubLastSeenAt ? minutesSince(s.hubLastSeenAt) > 15 : true;

  return (
    <main>
      <div className="page-head">
        <div>
          <h1>{date === today ? "Today" : longDate(date)}</h1>
          <p className="secondary">
            {!s.hubLastSeenAt ? (
              <Status tone="warning">The shop&apos;s hub hasn&apos;t connected yet</Status>
            ) : offline ? (
              <Status tone="warning">The shop&apos;s hub last connected {ago(s.hubLastSeenAt)}. Sales since then will appear when it&apos;s back online.</Status>
            ) : (
              <Status tone="good">Shop connected · updated {ago(s.hubLastSeenAt)}</Status>
            )}
          </p>
        </div>
        <DateNav date={date} path={`/branches/${branchId}`} today={today} />
      </div>

      <section className="kpis" aria-label="Headline numbers">
        <StatTile hero label="Net sales" value={kesShort(s.sales.netCents)} note={s.sales.refundsCents > 0 ? `after ${kes(s.sales.refundsCents)} refunded` : undefined} />
        <StatTile label="Receipts" value={String(s.sales.count)} note={<Link href={`/branches/${branchId}/sales?date=${date}`}>See receipts</Link>} />
        <StatTile label="VAT collected" value={kesShort(s.sales.taxCents)} />
        <StatTile label="Deni owed to you" value={kesShort(s.deniOutstandingCents)} note={<Link href={`/branches/${branchId}/deni`}>See who owes</Link>} />
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="mpesa-h">
          <h2 id="mpesa-h">M-Pesa</h2>
          {mpesaTotal === 0 && s.mpesa.unclaimedCents === 0 && s.mpesa.problemCount === 0 ? (
            <Empty>No M-Pesa payments on this day.</Empty>
          ) : (
            <>
              <div className="meter-row" style={{ gridTemplateColumns: "1fr auto" }}>
                <span>{percent(s.mpesa.verifiedCents, mpesaTotal)}% confirmed by Safaricom</span>
                <span className="figure num">{kes(s.mpesa.verifiedCents)}</span>
                <div style={{ gridColumn: "1 / -1" }}>
                  <Meter value={s.mpesa.verifiedCents} max={mpesaTotal} label={`${kes(s.mpesa.verifiedCents)} of ${kes(mpesaTotal)} confirmed`} />
                </div>
              </div>
              <dl className="facts">
                <div>
                  <dt>Waiting for Safaricom</dt>
                  <dd className="num">{s.mpesa.pendingCents > 0 ? <Status tone="warning">{kes(s.mpesa.pendingCents)}</Status> : kes(0)}</dd>
                </div>
                <div>
                  <dt>Codes with a problem</dt>
                  <dd className="num">{s.mpesa.problemCount > 0 ? <Status tone="critical">{s.mpesa.problemCount}</Status> : 0}</dd>
                </div>
                <div>
                  <dt>Paid to your till, no sale</dt>
                  <dd className="num">{s.mpesa.unclaimedCents > 0 ? <Status tone="serious">{kes(s.mpesa.unclaimedCents)}</Status> : kes(0)}</dd>
                </div>
              </dl>
              {s.mpesa.unclaimedCents > 0 ? (
                <p className="muted" style={{ marginBottom: 0 }}>
                  Money reached your till but no receipt claimed it. A cashier may have forgotten to ring up a sale.
                </p>
              ) : null}
            </>
          )}
        </section>

        <section className="card" aria-labelledby="pay-h">
          <h2 id="pay-h">How customers paid</h2>
          {methods.length === 0 ? (
            <Empty>No sales on this day.</Empty>
          ) : (
            <div className="meter-list">
              {methods.map(([method, cents]) => (
                <div className="meter-row" key={method}>
                  <span>{METHOD_LABELS[method] ?? method}</span>
                  <Meter value={cents} max={paidTotal} label={`${METHOD_LABELS[method] ?? method}: ${kes(cents)}, ${percent(cents, paidTotal)}%`} />
                  <span className="figure num">{kes(cents)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid-2">
        <section className="card" aria-labelledby="stock-h">
          <h2 id="stock-h">Running low</h2>
          {s.lowStock.length === 0 ? (
            <Empty>Nothing is below its reorder level.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Product</th><th className="r">On hand</th><th className="r">Reorder at</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {s.lowStock.map((p) => (
                    <tr key={p.productCode}>
                      <td>{p.name}</td>
                      <td className="r num">{qty(p.onHand)}</td>
                      <td className="r num">{qty(p.reorderLevel)}</td>
                      <td>{Number(p.onHand) <= 0 ? <Status tone="critical">Out of stock</Status> : <Status tone="warning">Low</Status>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="shift-h">
          <h2 id="shift-h">Closed shifts</h2>
          {s.shifts.length === 0 ? (
            <Empty>No shift was closed on this day.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Cashier</th><th className="r">Sales</th><th>Cash drawer</th></tr>
                </thead>
                <tbody>
                  {s.shifts.map((sh) => (
                    <tr key={`${sh.tillId}-${sh.closedAt}`}>
                      <td>
                        {sh.cashierName}
                        <div className="muted" style={{ fontSize: "0.8rem" }}>{sh.tillId} · closed {clock(sh.closedAt)}</div>
                      </td>
                      <td className="r num">{kes(sh.salesTotalCents)}</td>
                      <td>
                        {sh.varianceCents === 0 ? (
                          <Status tone="good">Balanced</Status>
                        ) : sh.varianceCents < 0 ? (
                          <Status tone="critical">Short {kes(-sh.varianceCents)}</Status>
                        ) : (
                          <Status tone="warning">Over {kes(sh.varianceCents)}</Status>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
