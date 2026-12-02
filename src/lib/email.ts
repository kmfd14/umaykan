import { Resend } from "resend";

export type InviteEmailResult =
  | { ok: true; mode: "resend"; id: string }
  | { ok: true; mode: "local_fallback"; previewPassword: string }
  | { ok: false; error: string };

function fromAddress(): string {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Umaykan <onboarding@resend.dev>"
  );
}

/** Send owner invite with temporary password via Resend when configured. */
export async function sendOwnerInviteEmail(input: {
  to: string;
  name: string;
  tempPassword: string;
  loginUrl: string;
}): Promise<InviteEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.info(
      "[umaykan email] RESEND_API_KEY unset; local fallback invite",
      { to: input.to, tempPassword: input.tempPassword },
    );
    return {
      ok: true,
      mode: "local_fallback",
      previewPassword: input.tempPassword,
    };
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send(
    {
      from: fromAddress(),
      to: input.to,
      subject: "Your Umaykan owner account",
      text: [
        `Hi ${input.name},`,
        "",
        "An Umaykan platform admin created your owner account.",
        `Sign in: ${input.loginUrl}`,
        `Email: ${input.to}`,
        `Temporary password: ${input.tempPassword}`,
        "",
        "Please sign in and change this password after your first login.",
        "",
        "- Umaykan",
      ].join("\n"),
      html: `
        <p>Hi ${escapeHtml(input.name)},</p>
        <p>An Umaykan platform admin created your owner account.</p>
        <p><a href="${escapeHtml(input.loginUrl)}">Sign in to Umaykan</a></p>
        <p><strong>Email:</strong> ${escapeHtml(input.to)}<br/>
        <strong>Temporary password:</strong> ${escapeHtml(input.tempPassword)}</p>
        <p>Please sign in and change this password after your first login.</p>
        <p>- Umaykan</p>
      `,
    },
    {
      // Prevents duplicate invites if the admin action retries.
      idempotencyKey: `owner-invite/${input.to.toLowerCase()}`,
    },
  );
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, mode: "resend", id: data?.id ?? "" };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
