"use client";

import { Fragment } from "react";
import { splitCitations, type Citation } from "@/lib/chat";
import { SourceNumber } from "./sources";

type AnswerTextProps = {
  text: string;
  citations: Citation[];
  openSource: number | null;
  onCite: (n: number) => void;
  streaming: boolean;
};

/**
 * SOURCE OF TRUTH KEYWORDS: AnswerText, citation chips, [S1], plain text answer, CitationChip
 * WHAT:  The answer as plain text with each [Sn] marker replaced by a numbered chip button.
 * WHY:   React text nodes escape everything, so this is safe for untrusted model output. Markers that
 *        point at no retrieved source are dropped rather than shown as broken chips.
 * WHERE: src/components/app/chat/chat-message.tsx.
 */
export function AnswerText({ text, citations, openSource, onCite, streaming }: AnswerTextProps) {
  const byNumber = new Map(citations.map((citation) => [citation.n, citation]));
  return (
    <p className="text-[0.95rem] leading-7 whitespace-pre-wrap text-foreground">
      {splitCitations(text).map((segment, index) => {
        if (segment.type === "text") return <Fragment key={index}>{segment.text}</Fragment>;
        const citation = byNumber.get(segment.n);
        return citation ? <CitationChip key={index} citation={citation} open={openSource === citation.n} onClick={() => onCite(citation.n)} /> : null;
      })}
      {streaming ? <span aria-hidden className="ml-1 inline-block h-[1.1em] w-[3px] translate-y-[3px] animate-pulse rounded-full bg-brand shadow-ember" /> : null}
    </p>
  );
}

function CitationChip({ citation, open, onClick }: { citation: Citation; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={`Source ${citation.n}: ${citation.title}`}
      title={citation.title}
      className="mx-0.5 inline-flex -translate-y-px align-middle transition-transform hover:-translate-y-0.5"
    >
      <SourceNumber n={citation.n} active={open} />
    </button>
  );
}
