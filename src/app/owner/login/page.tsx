export const instant = false;

import { OwnerLoginForm } from "@/components/owner-login-form";

export default function OwnerLoginPage() {
  return (
    <main className="mx-auto flex min-h-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <p className="text-xs uppercase tracking-[0.22em] text-[color:var(--bahay-palm)]">
        BahayLink
      </p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl text-[color:var(--bahay-lagoon-deep)]">
        Owner access
      </h1>
      <p className="mt-3 text-sm text-[color:var(--bahay-ink)]/70">
        Publish the app as <strong>public</strong> so guests can open confirmation
        links. Use your owner access secret here to open the dashboard, board, and
        accounting pages.
      </p>
      <div className="mt-8">
        <OwnerLoginForm />
      </div>
    </main>
  );
}
