import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import type { LandingLimits } from "@/components/landing/limits";
import { Nav } from "@/components/landing/nav";
import { Developers } from "@/components/landing/sections/developers";
import { Faq } from "@/components/landing/sections/faq";
import { FeatureBento } from "@/components/landing/sections/feature-bento";
import { GlowCta } from "@/components/landing/sections/final-cta";
import { HowItWorks } from "@/components/landing/sections/how-it-works";
import { Pricing } from "@/components/landing/sections/pricing";
import { WhySumz } from "@/components/landing/sections/why-sumz";
import { WorksEverywhere } from "@/components/landing/sections/works-everywhere";
import { ButtonLink } from "@/components/ui/button";
import { serverEnv } from "@/server/env";
import { getSession } from "@/server/session";

const limits: LandingLimits = {
  summariesPerDay: serverEnv.SUMMARY_DAILY_LIMIT,
  questionsPerDay: serverEnv.CHAT_DAILY_LIMIT,
  importMaxItems: serverEnv.IMPORT_MAX_ITEMS,
  apiRequestsPerMinute: serverEnv.API_RATE_LIMIT_PER_MINUTE,
};

export default async function HomePage() {
  const signedIn = Boolean(await getSession());
  return (
    <>
      <Nav signedIn={signedIn} />
      <main>
        <Hero signedIn={signedIn} dailyLimit={limits.summariesPerDay} />
        <WorksEverywhere />
        <WhySumz dailyLimit={limits.summariesPerDay} />
        <FeatureBento importMaxItems={limits.importMaxItems} />
        <HowItWorks />
        <Developers baseUrl={serverEnv.BETTER_AUTH_URL} requestsPerMinute={limits.apiRequestsPerMinute} signedIn={signedIn} />
        <Pricing limits={limits} signedIn={signedIn} salesEmail={serverEnv.SALES_EMAIL ?? null} />
        <Faq limits={limits} />
        <GlowCta
          title={
            <>
              Your reading list, <span className="text-gradient-brand">finally finished.</span>
            </>
          }
          body={`Free to start. ${limits.summariesPerDay} summaries a day. No card needed.`}
        >
          <ButtonLink href={signedIn ? "/app" : "/sign-up"} size="lg">
            {signedIn ? "Open your library" : "Create your account"}
          </ButtonLink>
        </GlowCta>
      </main>
      <Footer />
    </>
  );
}
