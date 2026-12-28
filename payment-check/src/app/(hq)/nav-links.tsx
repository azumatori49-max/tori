"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "ダッシュボード" },
  { href: "/grid", label: "月次グリッド" },
  { href: "/import/mf", label: "MF入金CSV" },
  { href: "/import/pos", label: "POS売上CSV" },
  { href: "/history", label: "取込履歴" },
  { href: "/master/users", label: "ユーザー" },
  { href: "/master/stores", label: "店舗" },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="order-last -mx-4 flex w-screen items-center gap-1 overflow-x-auto px-4 pb-2 lg:order-none lg:mx-0 lg:w-auto lg:min-w-0 lg:flex-1 lg:px-0 lg:pb-0">
      {navItems.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-8 shrink-0 items-center whitespace-nowrap rounded-md px-3 text-body transition ${
              active
                ? "bg-neutral-900 font-medium text-white"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
