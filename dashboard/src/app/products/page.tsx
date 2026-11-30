import Link from "next/link";
import { Empty, Status } from "@/components/ui";
import { ownerApi } from "@/lib/api";
import { kes, qty, TAX_LABELS } from "@/lib/format";
import type { Product } from "@/lib/types";

export default async function ProductsPage() {
  const products = (await ownerApi<Product[]>("/products")).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <main>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p className="secondary">{products.length} products. Prices include VAT.</p>
        </div>
        <Link className="button" href="/products/new">Add product</Link>
      </div>
      <section className="card">
        {products.length === 0 ? (
          <Empty>No products yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th className="r">Price</th><th>VAT</th><th>Barcode</th><th className="r">Reorder at</th><th /></tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.code}>
                    <td>
                      {p.name} {!p.active ? <Status tone="serious">Not on sale</Status> : null}
                      <div className="muted num" style={{ fontSize: "0.8rem" }}>{p.code}{p.isService ? " · service" : ""}</div>
                    </td>
                    <td className="r num">{kes(p.priceCents)}</td>
                    <td>{TAX_LABELS[p.taxType] ?? p.taxType}</td>
                    <td className="num">{p.barcode ?? <span className="muted">—</span>}</td>
                    <td className="r num">{p.isService ? <span className="muted">—</span> : qty(p.reorderLevelMilli / 1000)}</td>
                    <td className="r"><Link href={`/products/${encodeURIComponent(p.code)}`}>Edit</Link></td>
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
