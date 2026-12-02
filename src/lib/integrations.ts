import { isRemotePostgres } from "@/lib/db";

export type IntegrationStatus = {
  database: "supabase" | "postgres" | "pglite";
  resendConfigured: boolean;
  bootstrapConfigured: boolean;
};

/** Non-secret status for ops / health checks. */
export function getIntegrationStatus(): IntegrationStatus {
  const url =
    process.env.SUPABASE_DB_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "";
  let database: IntegrationStatus["database"] = "pglite";
  if (url) {
    database = /supabase\.(co|com)/i.test(url) || process.env.SUPABASE_DB_URL
      ? "supabase"
      : "postgres";
  }
  return {
    database: isRemotePostgres() ? database : "pglite",
    resendConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    bootstrapConfigured: Boolean(
      process.env.BOOTSTRAP_ADMIN_EMAIL?.trim() &&
        process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim(),
    ),
  };
}
