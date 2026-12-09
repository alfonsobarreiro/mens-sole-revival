import "server-only";
import { checkBotId } from "botid/server";

/**
 * True when a form submission should be dropped silently.
 *
 * Two signals: the hidden "company" field (people never see it, form-filling
 * bots tend to fill it) and Vercel BotID, which the client challenge in
 * instrumentation-client.ts attaches to every POST. A bot check that cannot
 * run counts as automated: in December 2026 the signup form was used to
 * list-bomb strangers, and a missed real signup costs less than a confirmation
 * email sent to someone who never asked for it.
 *
 * Callers return their normal success state so a bot learns nothing.
 */
export async function looksAutomated(formData: FormData): Promise<boolean> {
  const honeypot = (formData.get("company") as string | null)?.trim();
  if (honeypot) return true;
  try {
    return (await checkBotId()).isBot;
  } catch (err) {
    console.error("[form-guard] bot check unavailable", {
      type: err instanceof Error ? err.name : typeof err,
    });
    return true;
  }
}
