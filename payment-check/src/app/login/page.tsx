import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const session = getSession();
  if (session) {
    redirect(
      session.mustChange
        ? "/change-password"
        : session.role === "hq"
          ? "/dashboard"
          : "/store"
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-neutral-900 text-title text-white">
        入
      </div>
      <h1 className="text-title font-semibold text-neutral-900">入金確認システム</h1>
      <p className="mt-1 text-caption text-neutral-500">ログイン</p>

      <div className="card mt-6 w-full max-w-form p-6 shadow-sm">
        <LoginForm />
      </div>

      <p className="mt-8 text-caption text-neutral-500">© 2026 入金確認システム</p>
    </main>
  );
}
