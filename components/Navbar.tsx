"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const tabs = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/readings", label: "Readings" },
  { href: "/assignments", label: "Devices" },
  { href: "/employees", label: "Employees" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-black/[.08] bg-white px-6 dark:border-white/[.145] dark:bg-zinc-950">
      <div className="flex items-center gap-8">
        <span className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
          PhysioTrack
        </span>
        <nav className="flex items-center gap-1">
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-black/[.06] text-black dark:bg-white/[.1] dark:text-zinc-50"
                    : "text-zinc-600 hover:bg-black/[.04] dark:text-zinc-400 dark:hover:bg-white/[.06]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="flex h-10 items-center justify-center rounded-lg border border-black/[.08] px-4 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.145] dark:hover:bg-white/[.06]"
      >
        Log Out
      </button>
    </header>
  );
}
