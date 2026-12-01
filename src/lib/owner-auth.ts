import { cookies, headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export const OWNER_COOKIE = "bahaylink_owner";

export function getOwnerAccessSecret(): string {
  return process.env.OWNER_ACCESS_SECRET?.trim() || "dev-owner-access";
}

/**
 * Owner access for mixed public+ops apps:
 * - Cursor identity when the app is private/team (header present)
 * - Shared OWNER_ACCESS_SECRET via cookie or x-owner-secret header when public
 */
export async function assertOwnerAccess(
  request?: Request,
): Promise<{ ok: true } | { ok: false; response: Response }> {
  if (request) {
    const identity = await getIdentity(request);
    if (identity.verified) return { ok: true };

    const headerSecret = request.headers.get("x-owner-secret") ?? "";
    if (headerSecret && headerSecret === getOwnerAccessSecret()) {
      return { ok: true };
    }

    const cookieHeader = request.headers.get("cookie") ?? "";
    if (cookieHasOwner(cookieHeader)) return { ok: true };
  } else {
    const headerList = await headers();
    const synthetic = new Request("http://local/owner", { headers: headerList });
    const identity = await getIdentity(synthetic);
    if (identity.verified) return { ok: true };

    const jar = await cookies();
    if (jar.get(OWNER_COOKIE)?.value === getOwnerAccessSecret()) {
      return { ok: true };
    }
  }

  return {
    ok: false,
    response: Response.json({ error: "unauthorized" }, { status: 401 }),
  };
}

export async function requireOwnerPage(): Promise<boolean> {
  const result = await assertOwnerAccess();
  return result.ok;
}

function cookieHasOwner(cookieHeader: string): boolean {
  const parts = cookieHeader.split(";").map((p) => p.trim());
  const match = parts.find((p) => p.startsWith(`${OWNER_COOKIE}=`));
  if (!match) return false;
  const value = decodeURIComponent(match.slice(OWNER_COOKIE.length + 1));
  return value === getOwnerAccessSecret();
}
