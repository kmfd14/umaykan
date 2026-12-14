/**
 * Idempotent demo seed against the DB in env (PGlite or Supabase).
 *
 *   npm run seed:demo
 *
 * For Supabase, set UMAYKAN_SEED_DEMO=1 in .env.local.
 */
import {
  DEMO_OWNER_EMAIL,
  DEMO_RESORT_ID,
  DEMO_SLUG,
  ensureSeeded,
} from "../src/lib/seed";
import { sql } from "../src/lib/db";

async function main() {
  await ensureSeeded();

  const owners = await sql<{ id: string; email: string; role: string }>(
    `select id, email, role from users where email = $1`,
    [DEMO_OWNER_EMAIL],
  );
  const resorts = await sql<{
    id: string;
    slug: string;
    owner_user_id: string;
  }>(`select id, slug, owner_user_id from resort where id = $1`, [
    DEMO_RESORT_ID,
  ]);
  const bookingCount = await sql<{ n: string }>(
    `select count(*)::text as n from bookings where resort_id = $1`,
    [DEMO_RESORT_ID],
  );

  const owner = owners[0];
  const resort = resorts[0];
  if (!owner) {
    console.error(
      "seed-demo: owner missing — is UMAYKAN_SEED_DEMO=1 set for Supabase?",
    );
    process.exit(1);
  }
  if (!resort || resort.slug !== DEMO_SLUG) {
    console.error("seed-demo: Silong resort missing");
    process.exit(1);
  }
  if (resort.owner_user_id !== owner.id) {
    console.error("seed-demo: resort owner_user_id does not match demo owner");
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        owner: owner.email,
        resort: resort.slug,
        bookings: Number(bookingCount[0]?.n ?? 0),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
