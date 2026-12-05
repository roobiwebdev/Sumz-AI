import { Fragment } from "react";

export type CodeLanguage = "bash" | "js" | "json" | "http" | "python";

const TOKEN = new RegExp(
  [
    String.raw`(?<comment>\/\/[^\n]*|(?:^|(?<=\s))#[^\n]*)`,
    String.raw`(?<string>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\x60(?:[^\x60\\]|\\.)*\x60)`,
    String.raw`(?<keyword>(?<!\.)\b(?:const|let|import|from|export|function|return|await|async|if|else|new|true|false|null|throw|for|of)\b)`,
    String.raw`(?<number>\b\d+(?:\.\d+)?\b)`,
    String.raw`(?<flag>(?<=\s)--?[a-zA-Z][\w-]*)`,
  ].join("|"),
  "gm",
);

const TOKEN_CLASS: Record<string, string> = {
  comment: "italic text-[color-mix(in_oklab,var(--code-fg)_58%,transparent)]",
  string: "text-brand-soft",
  keyword: "text-accent-soft",
  number: "text-brand",
  flag: "text-accent-soft",
};

function appliesTo(kind: string, text: string, language: CodeLanguage): boolean {
  if (kind === "flag") return language === "bash";
  if (kind === "comment") return text.startsWith("#") ? language === "bash" || language === "http" || language === "python" : language === "js";
  return true;
}

/**
 * SOURCE OF TRUTH KEYWORDS: highlightCode, syntax highlighting, code tokens, docs code colors
 * WHAT:  A tiny regex highlighter for the docs' curl, JavaScript and JSON samples (strings, comments,
 *        keywords, numbers, flags) using brand tokens.
 * WHY:   The samples are short and fixed, so a 30-line highlighter beats shipping a syntax library.
 * WHERE: src/components/docs/code.tsx.
 */
export function highlightCode(code: string, language: CodeLanguage): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0];
    if (!kind || !appliesTo(kind, match[0], language)) continue;
    const index = match.index;
    if (index > last) nodes.push(<Fragment key={`t${last}`}>{code.slice(last, index)}</Fragment>);
    nodes.push(
      <span key={`k${index}`} className={TOKEN_CLASS[kind]}>
        {match[0]}
      </span>,
    );
    last = index + match[0].length;
  }
  if (last < code.length) nodes.push(<Fragment key={`t${last}`}>{code.slice(last)}</Fragment>);
  return nodes;
}
