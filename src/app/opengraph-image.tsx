import { hostnameOf } from "@/lib/url";
import { serverEnv } from "@/server/env";
import { OG_CONTENT_TYPE, OG_IMAGE_SIZE, renderOgCard } from "@/server/og-image";

export const alt = "Sumz AI: the gist of any article in seconds";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return renderOgCard({
    eyebrow: "AI article summaries",
    title: "The gist of any article in seconds",
    label: "How it works",
    body: "Paste a link and get three clear sentences: the main point, the key facts and why it matters.",
    footer: hostnameOf(serverEnv.BETTER_AUTH_URL) ?? "Sumz AI",
  });
}
