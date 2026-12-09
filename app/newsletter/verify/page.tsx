import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/Container";
import SiteLayout from "@/components/SiteLayout";
import { Button } from "@/components/ui";
import { type } from "@/components/typography";
import { verifyConfirmToken } from "@/lib/newsletter-token";

// The confirmation link lands here. One button does the confirming, so a
// mail scanner that fetches the link changes nothing (see the confirm route).
export const metadata: Metadata = {
  title: "Confirm your subscription",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  const valid = Boolean(verifyConfirmToken(token));

  return (
    <SiteLayout>
      <section className="border-b border-neutral-200 py-16 md:py-24">
        <Container>
          <div className="max-w-2xl">
            {valid ? (
              <>
                <p className={type.overline}>One more step</p>
                <h1 className={`mt-3 ${type.h1}`}>Confirm your subscription.</h1>
                <p className={`mt-6 ${type.lead}`}>
                  Press the button to start getting new guides by email. If you
                  didn&apos;t sign up, close this page and nothing happens.
                </p>
                <form method="post" action="/newsletter/confirm" className="mt-8">
                  <input type="hidden" name="token" value={token} />
                  <Button type="submit">Confirm subscription</Button>
                </form>
              </>
            ) : (
              <>
                <p className={type.overline}>Link problem</p>
                <h1 className={`mt-3 ${type.h1}`}>This link didn&apos;t work.</h1>
                <p className={`mt-6 ${type.lead}`}>
                  It&apos;s invalid or has expired (links last 48 hours). Subscribe
                  again and we&apos;ll send a fresh one.
                </p>
                <div className="mt-8">
                  <Link href="/newsletter" className="text-link underline underline-offset-4 hover:text-link-hover">
                    Go to the newsletter page
                  </Link>
                </div>
              </>
            )}
          </div>
        </Container>
      </section>
    </SiteLayout>
  );
}
