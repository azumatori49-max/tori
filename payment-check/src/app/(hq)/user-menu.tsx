"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function UserMenu({ name }: { name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function onLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative shrink-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 items-center gap-2 rounded-full border border-neutral-200 pl-1 pr-3 text-body text-neutral-700 transition hover:bg-neutral-100"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-caption font-semibold">
          {name.slice(0, 1)}
        </span>
        <span className="max-w-32 truncate">{name}</span>
        <span className="text-caption text-neutral-500">▾</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-40 rounded-md border border-neutral-200 bg-white py-1 shadow-lg">
            <button
              onClick={onLogout}
              className="flex h-8 w-full items-center px-3 text-left text-body text-neutral-700 hover:bg-neutral-100"
            >
              ログアウト
            </button>
          </div>
        </>
      )}
    </div>
  );
}
