import Link from "next/link";

export function MasterTabs({ active }: { active: "users" | "stores" }) {
  return (
    <div>
      <h1 className="text-title font-semibold">マスタ管理</h1>
      <div className="mt-4 flex gap-1">
        <Link
          href="/master/users"
          className={`flex h-8 items-center rounded-md px-3 text-body transition ${
            active === "users"
              ? "bg-neutral-200 font-medium text-neutral-900"
              : "text-neutral-500 hover:bg-neutral-100"
          }`}
        >
          ユーザー
        </Link>
        <Link
          href="/master/stores"
          className={`flex h-8 items-center rounded-md px-3 text-body transition ${
            active === "stores"
              ? "bg-neutral-200 font-medium text-neutral-900"
              : "text-neutral-500 hover:bg-neutral-100"
          }`}
        >
          店舗
        </Link>
      </div>
    </div>
  );
}
