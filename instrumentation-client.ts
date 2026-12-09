import { initBotId } from "botid/client/core";

// Vercel BotID (basic mode): attaches an invisible challenge to requests for
// the routes below. "/*" covers every POST, which includes the server actions
// behind the signup, assessment-email and progress forms (they post to the
// page's own path). The server checks live in app/api/ask/route.ts and
// lib/form-guard.ts.
//
// The challenge script is served from a same-origin path that withBotId() in
// next.config.ts forwards to Vercel. Production builds only: the server check
// already returns HUMAN in development, so the client adds nothing locally.
if (process.env.NODE_ENV === "production") {
  initBotId({
    protect: [{ path: "/*", method: "POST" }],
  });
}
