"use client";

import Link from "next/link";
import { useActionState } from "react";
import { TAX_LABELS } from "@/lib/format";
import type { Product } from "@/lib/types";
import { saveProduct, type ProductFormState } from "./actions";

/** Add or edit a product. Prices are in shillings, VAT included, as on the shelf. */
export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState<ProductFormState, FormData>(saveProduct, {});
  const f = state.fields;
  const value = (name: string, fallback: string) => f?.[name] ?? fallback;
  const checked = (name: string, fallback: boolean) => (f ? f[name] === "on" : fallback);

  return (
    <form className="form" action={action}>
      {product ? <input type="hidden" name="code" value={product.code} /> : null}
      <label>
        <span>Name</span>
        <input name="name" required defaultValue={value("name", product?.name ?? "")} />
      </label>
      <div className="row">
        <label>
          <span>Price (KES, VAT included)</span>
          <input name="price" inputMode="decimal" required defaultValue={value("price", product ? String(product.priceCents / 100) : "")} />
        </label>
        <label>
          <span>VAT type</span>
          <select name="taxType" defaultValue={value("taxType", product?.taxType ?? "B")}>
            {Object.entries(TAX_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <label>
          <span>KRA item classification code</span>
          <input name="itemClassCode" inputMode="numeric" required defaultValue={value("itemClassCode", product?.itemClassCode ?? "")} />
          <span className="hint">From KRA&apos;s item classification list.</span>
        </label>
        <label>
          <span>Barcode</span>
          <input name="barcode" inputMode="numeric" defaultValue={value("barcode", product?.barcode ?? "")} />
        </label>
      </div>
      <div className="row">
        <label>
          <span>Reorder when stock falls to</span>
          <input name="reorder" inputMode="decimal" defaultValue={value("reorder", product ? String(product.reorderLevelMilli / 1000) : "0")} />
        </label>
        <div />
      </div>
      <input type="hidden" name="qtyUnitCode" value={product?.qtyUnitCode ?? "U"} />
      <input type="hidden" name="pkgUnitCode" value={product?.pkgUnitCode ?? "NT"} />
      <label className="check">
        <input type="checkbox" name="isService" defaultChecked={checked("isService", product?.isService ?? false)} />
        <span>This is a service (no stock)</span>
      </label>
      <label className="check">
        <input type="checkbox" name="active" defaultChecked={checked("active", product?.active ?? true)} />
        <span>On sale at the tills</span>
      </label>
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div className="datenav">
        <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <Link className="button quiet" href="/products">Cancel</Link>
      </div>
      <p className="hint">Changes reach each shop&apos;s tills the next time its hub syncs, usually within a few seconds.</p>
    </form>
  );
}
