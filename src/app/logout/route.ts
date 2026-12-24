import { destroySession } from "@/lib/auth";

function homeRedirect() {
  // Relative Location keeps the browser on the same host (127.0.0.1 vs localhost).
  return new Response(null, {
    status: 303,
    headers: { Location: "/" },
  });
}

/** Prefetch and link GET must not clear the session. */
export async function GET() {
  return homeRedirect();
}

export async function POST() {
  await destroySession();
  return homeRedirect();
}
