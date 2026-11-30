"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BranchNav({ branchId }: { branchId: string }) {
  const path = usePathname();
  const links = [
    { href: `/branches/${branchId}`, label: "Today" },
    { href: `/branches/${branchId}/sales`, label: "Receipts" },
    { href: `/branches/${branchId}/deni`, label: "Deni" },
    { href: "/products", label: "Products" },
  ];
  return (
    <nav className="topnav" aria-label="Sections">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
