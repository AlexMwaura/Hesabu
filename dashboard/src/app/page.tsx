import { redirect } from "next/navigation";
import { ownerApi } from "@/lib/api";
import type { Branch } from "@/lib/types";

export default async function Home() {
  const branches = await ownerApi<Branch[]>("/branches");
  if (branches.length === 0) {
    return (
      <main>
        <div className="card">
          <h1>No branches yet</h1>
          <p className="secondary">Your business has no branches set up. Hesabu support adds them when your hub is installed.</p>
        </div>
      </main>
    );
  }
  redirect(`/branches/${branches[0].id}`);
}
