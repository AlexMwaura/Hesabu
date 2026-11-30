import type { ReactNode } from "react";
import { TopBar } from "@/components/TopBar";
import { ownerApi } from "@/lib/api";
import type { Branch } from "@/lib/types";

export default async function ProductsLayout({ children }: { children: ReactNode }) {
  const branches = await ownerApi<Branch[]>("/branches");
  return (
    <>
      <TopBar branches={branches} />
      {children}
    </>
  );
}
