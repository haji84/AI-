import type { MemoryQuery } from "./memory-store.ts";
import type { MemoryRecord } from "./types.ts";

function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase().trim();
}

// Japanese noun compounds are often joined by particles rather than spaces.
// Preserve complete Latin tokens and match compound fragments only for CJK.
const segments = /[\p{Script=Han}\p{Script=Katakana}ー]+|\p{Script=Hiragana}+|[\p{Script=Latin}\p{N}_-]+|\p{L}+/gu;
const negated = /(?:ない|ません|禁止|\b(?:no|not|never)\b)/u;

function terms(text: string): Set<string> {
  return new Set((text.match(segments) ?? []).filter(word => !/^\p{Script=Hiragana}$/u.test(word)));
}

export function rankMemory(query: MemoryQuery): (record: Pick<MemoryRecord, "content" | "tags" | "confidence" | "source">) => number | null {
  const text = normalize(query.text ?? "").replace(/[?!.。]+$/u, "");
  const needles = terms(text);
  const hasTopic = /[\p{Script=Han}\p{Script=Katakana}]/u.test(text);
  // In an explicit noun の attribute question the attribute can be common
  // to many unrelated entities. Require the named noun as well.
  const subject = /^([\p{Script=Han}\p{Script=Katakana}ー]{2,})の(?=[\p{Script=Han}\p{Script=Katakana}])/u.exec(text)?.[1];
  const negative = negated.test(text);
  const affirmative = /(?:する|します)(?:か)?$/u.test(text);
  return record => {
    const tagMatches = query.tags?.filter(tag => record.tags.includes(tag)).length ?? 0;
    const weight = record.confidence + tagMatches * 3;
    if (!query.text?.trim()) return weight;
    const content = normalize(record.content);
    const haystack = normalize([content, ...record.tags, record.source ?? ""].join(" "));
    if (subject && !haystack.includes(subject)) return null;
    const tokens = terms(haystack);
    let matches = 0;
    for (const word of needles) {
      // A shared auxiliary or ending alone is not evidence of the same topic.
      if (hasTopic && /^\p{Script=Hiragana}+$/u.test(word)) continue;
      if (tokens.has(word) ||
          (/^[a-z]{3,}$/u.test(word) && tokens.has(word + "s")) ||
          (/^[\p{Script=Han}\p{Script=Katakana}ー]{2,}$/u.test(word) && haystack.includes(word))) matches++;
    }
    if (!matches || (negative && !negated.test(content))) return null;
    const verbMatch = affirmative && /(?:する|します)[。.]?$/u.test(content);
    return weight + matches * 2 + (content.includes(text) || verbMatch ? 2 : 0);
  };
}
