import { notFound } from "next/navigation";
import { ownerApi } from "@/lib/api";
import type { Product } from "@/lib/types";
import { ProductForm } from "../ProductForm";

export default async function EditProductPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const product = (await ownerApi<Product[]>("/products")).find((p) => p.code === decodeURIComponent(code));
  if (!product) notFound();
  return (
    <main>
      <div className="page-head">
        <div>
          <h1>Edit {product.name}</h1>
          <p className="secondary num">{product.code}</p>
        </div>
      </div>
      <section className="card"><ProductForm product={product} /></section>
    </main>
  );
}
