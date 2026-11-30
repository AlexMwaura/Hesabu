"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, ownerApi } from "@/lib/api";
import { toCents } from "@/lib/format";
import type { TaxType } from "@/lib/types";

export type ProductFormState = { error?: string; fields?: Record<string, string> };

const TAX_TYPES: TaxType[] = ["A", "B", "C", "D", "E"];

/** Creates a product (no code: Hesabu generates a KRA item code) or updates one by code. */
export async function saveProduct(_prev: ProductFormState, form: FormData): Promise<ProductFormState> {
  const fields = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const code = fields.code?.trim() || undefined;
  const name = fields.name?.trim() ?? "";
  const price = toCents(fields.price ?? "");
  const reorder = fields.reorder?.trim() ? Number(fields.reorder) : 0;
  const taxType = fields.taxType as TaxType;
  const itemClassCode = fields.itemClassCode?.trim() ?? "";

  if (!name) return { error: "Give the product a name.", fields };
  if (price === null) return { error: "Price must be an amount in shillings, like 350 or 99.50.", fields };
  if (!TAX_TYPES.includes(taxType)) return { error: "Choose a VAT type.", fields };
  if (!/^\d{6,10}$/.test(itemClassCode)) return { error: "KRA item classification codes are 6 to 10 digits.", fields };
  if (!Number.isFinite(reorder) || reorder < 0) return { error: "Reorder level must be zero or more.", fields };

  const body = {
    name,
    priceCents: price,
    taxType,
    itemClassCode,
    barcode: fields.barcode?.trim() || null,
    isService: fields.isService === "on",
    active: fields.active === "on",
    reorderLevelMilli: Math.round(reorder * 1000),
    qtyUnitCode: fields.qtyUnitCode?.trim() || "U",
    pkgUnitCode: fields.pkgUnitCode?.trim() || "NT",
  };

  try {
    if (code) {
      await ownerApi(`/products/${encodeURIComponent(code)}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await ownerApi("/products", { method: "POST", body: JSON.stringify(body) });
    }
  } catch (e) {
    if (e instanceof ApiError) return { error: e.message, fields };
    throw e;
  }
  revalidatePath("/products");
  redirect("/products");
}
