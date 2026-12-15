/**
 * Messenger-style text helpers.
 * Meta Messenger bold is *like this* (single asterisks), not Markdown **bold**.
 */

/** Collapse Markdown **bold** into Messenger *bold*. Leaves existing *bold* alone. */
export function normalizeMessengerMarkup(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, "*$1*");
}

export type MessengerTextPart =
  | { type: "text"; value: string }
  | { type: "bold"; value: string };

/**
 * Split Messenger *bold* spans for rendering.
 * Does not treat ** as special (normalize first). Ignores empty ** pairs.
 */
export function parseMessengerBold(text: string): MessengerTextPart[] {
  const parts: MessengerTextPart[] = [];
  const re = /\*([^*\n]+)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      parts.push({ type: "text", value: text.slice(last, match.index) });
    }
    parts.push({ type: "bold", value: match[1] });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    parts.push({ type: "text", value: text.slice(last) });
  }
  if (parts.length === 0 && text) {
    parts.push({ type: "text", value: text });
  }
  return parts;
}
