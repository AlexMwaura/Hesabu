import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { TopBar } from "@/components/TopBar";
import { ownerApi } from "@/lib/api";
import type { Branch } from "@/lib/types";

export default async function BranchLayout({ children, params }: { children: ReactNode; params: Promise<{ branchId: string }> }) {
  const { branchId } = await params;
  const branches = await ownerApi<Branch[]>("/branches");
  const current = branches.find((b) => b.id === branchId);
  if (!current) notFound();
  return (
    <>
      <TopBar branches={branches} current={current} />
      {children}
    </>
  );
}
