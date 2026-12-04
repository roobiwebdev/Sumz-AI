import type { Metadata } from "next";
import { AuthCard, FormAlert } from "@/components/auth/auth-card";
import { ConnectPanel } from "@/components/extension/connect-panel";
import { ButtonLink } from "@/components/ui/button";
import { connectStateSchema } from "@/lib/extension-contract";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Connect the extension", robots: { index: false } };

export default async function ConnectExtensionPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { state = "" } = await searchParams;
  const user = await requireUser({ next: `/extension/connect?state=${encodeURIComponent(state)}` });
  const validState = connectStateSchema.safeParse(state).success;

  return (
    <AuthCard title="Connect the Sumz extension" description={`Signed in as ${user.email}`}>
      {validState ? (
        <ConnectPanel state={state} />
      ) : (
        <div className="space-y-5">
          <FormAlert>This connect link is missing its security code. Open the Sumz extension and press Connect again.</FormAlert>
          <ButtonLink href="/extension" variant="outline" className="w-full">
            How to install the extension
          </ButtonLink>
        </div>
      )}
    </AuthCard>
  );
}
