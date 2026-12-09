// ─────────────────────────────────────────────────────────────────────────────
// Newsletter double opt-in confirmation.
//
// GET  /newsletter/confirm?token=...  →  redirect to the confirm page, which
//      shows one button. Nothing changes on GET: mail-security scanners
//      (Outlook Safe Links, Mimecast, Proofpoint) fetch every link in an
//      inbound email, and in December 2026 that fetch was confirming people
//      whose addresses bots had typed into the signup form.
// POST /newsletter/confirm (form field "token")  →  verify signature + expiry,
//      flip the Resend contact to subscribed, notify alfonso@ only when the
//      contact actually changed state, redirect to the confirmed page.
// ─────────────────────────────────────────────────────────────────────────────
import { NextResponse, type NextRequest } from "next/server";
import { verifyConfirmToken } from "@/lib/newsletter-token";
import { emailRef } from "@/lib/log-safe";
import { EMAIL_FROM } from "@/lib/site";

export const dynamic = "force-dynamic";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const target = new URL("/newsletter/verify", req.nextUrl.origin);
  if (token) target.searchParams.set("token", token);
  return NextResponse.redirect(target);
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const token = (form?.get("token") as string | null) ?? "";
  const result = verifyConfirmToken(token);

  // 303 so the browser follows with a GET.
  const dest = (status: string) =>
    NextResponse.redirect(new URL(`/newsletter/confirmed?status=${status}`, req.nextUrl.origin), 303);

  if (!result) return dest("invalid");

  const { email } = result;
  const apiKey = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!apiKey || !audienceId) return dest("ok");

  const contactUrl = `https://api.resend.com/audiences/${audienceId}/contacts/${encodeURIComponent(email)}`;
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };

  try {
    // Only a pending contact turns into a new subscriber.
    const current = await fetch(contactUrl, { headers });
    const wasPending = current.ok ? Boolean((await current.json())?.unsubscribed) : false;
    if (!wasPending) return dest("ok");

    const patch = await fetch(contactUrl, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ unsubscribed: false }),
    });
    if (!patch.ok) {
      console.error("Resend (confirm update) error", { status: patch.status });
      return dest("ok");
    }

    console.log("[Newsletter confirm]", { email: emailRef(email), at: new Date().toISOString() });
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers,
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: ["alfonso@barreiro.com"],
        subject: `New confirmed subscriber — ${email}`,
        html: `<div style="font-family:sans-serif;color:#1a1a1a"><h3 style="color:#1C3F5E">New confirmed subscriber</h3><p>${escapeHtml(
          email
        )} confirmed their newsletter subscription.</p></div>`,
      }),
    });
  } catch (err) {
    console.error("Newsletter confirm error", { type: err instanceof Error ? err.name : typeof err });
  }

  return dest("ok");
}
