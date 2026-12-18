import type { EssayFeedback } from "./essay";

export type Segment = { text: string; mark?: { idx: number; kind: "strength" | "issue" } };
export type MatchedComment = EssayFeedback["inlineComments"][number] & { idx: number };

/**
 * Finds each comment's quote in the real essay text. A quote the AI invented, or that no longer
 * matches after whitespace differences, is dropped rather than shown pointing at the wrong place.
 * Matches are kept in reading order and never overlap.
 */
export function matchQuotes(essay: string, comments: EssayFeedback["inlineComments"]) {
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  const hay = norm(essay);
  type Range = { start: number; end: number; kind: "strength" | "issue"; note: string; quote: string };
  const ranges: Range[] = [];
  for (const c of comments) {
    const needle = norm(c.quote);
    if (!needle) continue;
    let at = -1;
    for (let from = 0; ; ) {
      const found = hay.indexOf(needle, from);
      if (found === -1) break;
      const end = found + needle.length;
      const overlaps = ranges.some((r) => found < r.end && end > r.start);
      if (!overlaps) { at = found; break; }
      from = found + 1;
    }
    if (at === -1) continue;
    ranges.push({ start: at, end: at + needle.length, kind: c.kind, note: c.note, quote: c.quote });
  }
  ranges.sort((a, b) => a.start - b.start);

  const segments: Segment[] = [];
  const matched: MatchedComment[] = [];
  let pos = 0;
  ranges.forEach((r, idx) => {
    if (r.start > pos) segments.push({ text: hay.slice(pos, r.start) });
    segments.push({ text: hay.slice(r.start, r.end), mark: { idx, kind: r.kind } });
    matched.push({ quote: r.quote, kind: r.kind, note: r.note, idx });
    pos = r.end;
  });
  if (pos < hay.length) segments.push({ text: hay.slice(pos) });
  return { segments, matched, droppedCount: comments.length - matched.length };
}
