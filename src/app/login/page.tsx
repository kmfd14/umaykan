export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/app/login/login-form";
import { PublicNav } from "@/components/public-nav";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export default async function LoginPage() {
  await connection();
  await ensureSeeded();
  const user = await getSessionUser();
  if (user) {
    redirect(user.role === "platform_admin" ? "/admin" : "/owner");
  }

  return (
    <main className="flex flex-1 flex-col">
      <PublicNav />
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 py-12">
        <div className="flex flex-col gap-2 text-center">
          <p className="type-eyebrow text-primary">Umaykan</p>
          <h1 className="type-title">Welcome back</h1>
        </div>
        <LoginForm />
        <p className="type-muted text-center">
          <Link href="/" className="text-primary underline-offset-4 hover:underline">
            Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}
