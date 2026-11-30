import { ProductForm } from "../ProductForm";

export default function NewProductPage() {
  return (
    <main>
      <div className="page-head"><h1>Add product</h1></div>
      <section className="card"><ProductForm /></section>
    </main>
  );
}
