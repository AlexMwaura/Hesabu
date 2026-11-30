import { Empty, Meter, Status } from "@/components/ui";
import { ownerApi } from "@/lib/api";
import { ago, kes, percent } from "@/lib/format";
import type { DeniCustomer } from "@/lib/types";

export default async function DeniPage({ params }: { params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  const customers = await ownerApi<DeniCustomer[]>(`/branches/${branchId}/customers`);
  const owing = customers.filter((c) => c.balanceCents > 0);
  const total = owing.reduce((sum, c) => sum + c.balanceCents, 0);

  return (
    <main>
      <div className="page-head">
        <div>
          <h1>Deni</h1>
          <p className="secondary">{owing.length} {owing.length === 1 ? "customer owes" : "customers owe"} you {kes(total)}</p>
        </div>
      </div>
      <section className="card">
        {customers.length === 0 ? (
          <Empty>No credit customers yet. Cashiers add them at the till.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Customer</th><th className="r">Owes</th><th style={{ width: "28%" }}>Of their limit</th><th className="r">Limit</th><th>Last change</th></tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const used = percent(c.balanceCents, c.creditLimitCents);
                  return (
                    <tr key={c.id}>
                      <td>{c.name}{c.phone ? <div className="muted num">{c.phone}</div> : null}</td>
                      <td className="r num">{kes(c.balanceCents)}</td>
                      <td>
                        <Meter value={c.balanceCents} max={c.creditLimitCents} label={`${c.name}: ${used}% of limit used`} />
                        <div className="muted" style={{ fontSize: "0.8rem", marginTop: 4 }}>
                          {used >= 90 ? <Status tone="warning">{used}% used</Status> : `${used}% used`}
                        </div>
                      </td>
                      <td className="r num">{kes(c.creditLimitCents)}</td>
                      <td className="muted">{ago(c.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
