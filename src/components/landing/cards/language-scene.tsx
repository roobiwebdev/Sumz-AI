import { envelope, span, typed } from "@/components/landing/film/ease";
import { cn } from "@/lib/cn";

export const LANGS = [
  {
    code: "EN",
    title: "Why sleep shapes what you remember",
    text: "Deep sleep replays the day's memories, which is why a full night helps you keep what you learned.",
  },
  {
    code: "ES",
    title: "Cómo las ciudades plantan bosques en sus azoteas",
    text: "Las azoteas verdes enfrían los edificios y dan refugio a aves e insectos en pleno centro.",
  },
  {
    code: "FR",
    title: "Le retour discret des trains de nuit",
    text: "Les trains de nuit reviennent en Europe, portés par des voyageurs qui préfèrent dormir que prendre l'avion.",
  },
] as const;
export const LANG_MS = 3200;

/**
 * SOURCE OF TRUTH KEYWORDS: LanguageScene, any language, LANGS, LANG_MS, multilingual summary, looping scene
 * WHAT:  Cycles English, Spanish and French articles and types each summary in the article's own language.
 * WHY:   Summaries keep the source language; this shows it in three seconds.
 * WHERE: src/components/landing/sections/*.
 */
export function LanguageScene({ t }: { t: number }) {
  const i = Math.floor(t / LANG_MS) % LANGS.length;
  const local = t % LANG_MS;
  const lang = LANGS[i] ?? LANGS[0];
  const o = envelope(local, 0, 300, LANG_MS - 350, LANG_MS);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
      <div className="mb-4 flex gap-1.5">
        {LANGS.map((l, n) => (
          <span
            key={l.code}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider",
              n === i ? "border-brand/60 bg-brand/15 text-brand" : "border-border text-subtle",
            )}
          >
            {l.code}
          </span>
        ))}
      </div>
      <div className="glass w-full max-w-sm rounded-2xl p-4" style={{ opacity: o, transform: `translateY(${(1 - o) * 10}px)` }}>
        <p className="truncate font-display text-[15px] font-bold">{lang.title}</p>
        <p className="mt-1.5 min-h-[3.75rem] text-[13px] leading-relaxed text-muted">
          {typed(lang.text, span(local, 450, 2300))}
          {local > 450 && local < 2300 ? <span className="ml-px inline-block h-3 w-[2px] translate-y-0.5 bg-brand" /> : null}
        </p>
      </div>
    </div>
  );
}
