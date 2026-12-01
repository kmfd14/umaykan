export function getMakeWebhookSecret(): string {
  return process.env.MAKE_WEBHOOK_SECRET?.trim() || "dev-make-webhook-secret";
}

export function assertMakeWebhookAuth(request: Request): Response | null {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${getMakeWebhookSecret()}`;
  if (header !== expected) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}
