import { destroySession } from "@/lib/auth";

function homeRedirect() {
  // Relative Location keeps the browser on the same host (127.0.0.1 vs localhost).
  return new Response(null, {
    status: 303,
    headers: { Location: "/" },
  });
}

export async function GET() {
  await destroySession();
  return homeRedirect();
}

export async function POST() {
  await destroySession();
  return homeRedirect();
}
