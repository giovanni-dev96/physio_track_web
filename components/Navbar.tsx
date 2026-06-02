"use client";

import { signOut } from "next-auth/react";

export default function Navbar() {
  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-black/[.08] bg-white px-6 dark:border-white/[.145] dark:bg-zinc-950">
      <span className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
        PhysioTrack
      </span>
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
