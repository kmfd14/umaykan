export const RESERVED_SLUGS = new Set([
  "admin",
  "owner",
  "login",
  "logout",
  "b",
  "api",
  "dashboard",
  "board",
  "accounting",
  "media",
  "rates",
  "bir",
  "book",
  "payment",
  "guest",
  "_next",
  "favicon.ico",
  "assets",
]);

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function assertValidSlug(slug: string): string {
  const value = slug.trim();
  if (value.length < 3 || value.length > 48) {
    throw new Error("Slug must be 3–48 characters");
  }
  if (!SLUG_RE.test(value)) {
    throw new Error("Slug must be lowercase kebab-case");
  }
  if (RESERVED_SLUGS.has(value)) {
    throw new Error("Slug is reserved");
  }
  return value;
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.trim());
}
