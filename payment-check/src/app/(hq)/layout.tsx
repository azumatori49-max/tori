import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { UserMenu } from "./user-menu";
import { NavLinks } from "./nav-links";
import { DbWarningBanner } from "../db-warning-banner";

export const dynamic = "force-dynamic";

export default function HqLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = getSession();
  if (!session) redirect("/login");
  if (session.mustChange) redirect("/change-password");
  if (session.role !== "hq") redirect("/store");

  return (
    <div className="min-h-screen">
      <DbWarningBanner />
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
        {/* lg 未満は 2 段 (1 段目: ロゴとユーザー / 2 段目: 横スクロールするナビ)、lg 以上は 48px の 1 段 */}
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-6 px-4 lg:flex-nowrap">
          <Link
            href="/dashboard"
            className="flex h-12 shrink-0 items-center gap-2 font-semibold text-neutral-900"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-neutral-900 text-caption text-white">
              入
            </span>
            <span className="text-body">入金確認システム</span>
          </Link>
          <div className="lg:order-last">
            <UserMenu name={session.name} />
          </div>
          <NavLinks />
        </div>
      </header>
      <main className="mx-auto max-w-page px-4 py-6">{children}</main>
    </div>
  );
}
