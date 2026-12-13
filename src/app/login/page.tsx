export const instant = false;

import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/app/login/login-form";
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
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="flex flex-col items-center gap-4 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/umaykan-mark.svg"
          alt="Umaykan"
          width={220}
          height={55}
          className="h-12 w-auto"
        />
        <h1 className="type-title">Welcome back</h1>
      </div>
      <LoginForm />
      <p className="type-muted text-center">
        <Link
          href="/"
          className="text-primary underline-offset-4 transition-colors hover:underline"
        >
          Back to home
        </Link>
      </p>
    </main>
  );
}
