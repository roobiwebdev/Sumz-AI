import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * SOURCE OF TRUTH KEYWORDS: OG_IMAGE_SIZE, renderOgCard, OgCard, opengraph image, twitter image, social card, Inter
 * WHAT:  Renders the branded 1200×630 social card used by the landing page and every share page.
 * WHY:   One renderer keeps every link preview on brand. Fonts are bundled Inter TTFs (OFL, in
 *        src/assets/fonts) because Satori can't read woff2 or variable fonts. Satori can't read CSS
 *        variables, so the palette below mirrors the tokens in src/app/globals.css.
 * WHERE: src/app/opengraph-image.tsx, src/app/s/[slug]/opengraph-image.tsx and twitter-image.tsx.
 */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

export type OgCard = { eyebrow: string; title: string; label: string; body: string; footer: string };

const palette = {
  background: "#050505",
  surface: "#0c0c0c",
  border: "#232323",
  foreground: "#f5f5f5",
  muted: "#a3a3a3",
  subtle: "#737373",
  brand: "#f59e0b",
  brandStrong: "#ea580c",
  brandSoft: "#eab308",
  accent: "#2563eb",
} as const;

const TITLE_MAX = 110;
const BODY_MAX = 190;
const FONT_DIR = join(process.cwd(), "src/assets/fonts");

let fontsPromise: ReturnType<typeof loadFonts> | undefined;

export async function renderOgCard(card: OgCard): Promise<ImageResponse> {
  fontsPromise ??= loadFonts();
  return new ImageResponse(<CardImage card={card} />, { ...OG_IMAGE_SIZE, fonts: await fontsPromise });
}

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

async function loadFonts() {
  const [regular, semibold, bold] = await Promise.all(
    ["Inter-Regular.ttf", "Inter-SemiBold.ttf", "InterDisplay-Bold.ttf"].map((file) => readFile(join(FONT_DIR, file))),
  );
  return [
    { name: "Inter", data: toArrayBuffer(regular), weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: toArrayBuffer(semibold), weight: 600 as const, style: "normal" as const },
    { name: "Inter", data: toArrayBuffer(bold), weight: 700 as const, style: "normal" as const },
  ];
}

function toArrayBuffer(buffer: Buffer | undefined): ArrayBuffer {
  if (!buffer) throw new Error("OG font file missing");
  return Uint8Array.from(buffer).buffer;
}

function CardImage({ card }: { card: OgCard }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        fontFamily: "Inter",
        color: palette.foreground,
        backgroundColor: palette.background,
        backgroundImage: [
          `radial-gradient(circle at 92% 0%, ${palette.brandStrong}66 0%, transparent 45%)`,
          `radial-gradient(circle at 0% 100%, ${palette.brand}40 0%, transparent 40%)`,
          `radial-gradient(circle at 8% 8%, ${palette.accent}30 0%, transparent 35%)`,
        ].join(", "),
      }}
    >
      <Header eyebrow={card.eyebrow} />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, lineClamp: 2, display: "block" }}>
          {clip(card.title, TITLE_MAX)}
        </div>
        <div
          style={{
            marginTop: 36,
            display: "flex",
            flexDirection: "column",
            padding: "24px 28px",
            borderRadius: 24,
            border: `1px solid ${palette.border}`,
            backgroundColor: `${palette.surface}cc`,
          }}
        >
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: 3, textTransform: "uppercase", color: palette.brand }}>{card.label}</div>
          <div style={{ marginTop: 10, fontSize: 28, lineHeight: 1.4, color: palette.muted, lineClamp: 2, display: "block" }}>
            {clip(card.body, BODY_MAX)}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 22, color: palette.subtle }}>
        <span>{card.footer}</span>
        <div style={{ width: 220, height: 6, borderRadius: 3, backgroundImage: `linear-gradient(90deg, ${palette.brand}, ${palette.brandStrong})` }} />
      </div>
    </div>
  );
}

function Header({ eyebrow }: { eyebrow: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundImage: `linear-gradient(90deg, ${palette.brand}, ${palette.brandStrong})`,
          }}
        >
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={palette.background} strokeWidth="2.4" strokeLinecap="round">
            <path d="M5 7h14M5 12h9M5 17h5" />
          </svg>
        </div>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
          <span>Sumz&nbsp;</span>
          <span
            style={{
              backgroundImage: `linear-gradient(90deg, ${palette.brand}, ${palette.brandStrong}, ${palette.brandSoft})`,
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            AI
          </span>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          padding: "10px 22px",
          borderRadius: 999,
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surface,
          fontSize: 22,
          color: palette.muted,
        }}
      >
        {eyebrow}
      </div>
    </div>
  );
}
