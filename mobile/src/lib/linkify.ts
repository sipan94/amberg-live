/** Splits text into plain parts and tappable links (web addresses, e-mail). No imports: testable. */
export type TextPart = { text: string; href?: string };

const LINK = /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/gi;

export function linkify(text: string): TextPart[] {
  const out: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const link = m[0].replace(/[.,;:!?)\]]+$/, ""); // punctuation after a link belongs to the sentence
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    const href = /^https?:/i.test(link) ? link : /^www\./i.test(link) ? `https://${link}` : `mailto:${link}`;
    out.push({ text: link, href });
    last = m.index + link.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
