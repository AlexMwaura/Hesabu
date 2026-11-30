import Link from "next/link";
import type { Branch } from "@/lib/types";
import { BranchNav } from "./BranchNav";

export function TopBar({ branches, current }: { branches: Branch[]; current?: Branch }) {
  const branch = current ?? branches[0];
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link className="brand" href="/">Hesabu</Link>
        {branch ? <BranchNav branchId={branch.id} /> : null}
        <span className="spacer" />
        {branches.length > 1 && current ? (
          <nav className="topnav" aria-label="Branches">
            {branches.map((b) => (
              <Link key={b.id} href={`/branches/${b.id}`} aria-current={b.id === current.id ? "page" : undefined}>{b.name}</Link>
            ))}
          </nav>
        ) : branch ? <span className="secondary">{branch.name}</span> : null}
        <form action="/logout" method="post">
          <button className="quiet" type="submit">Sign out</button>
        </form>
      </div>
    </header>
  );
}
