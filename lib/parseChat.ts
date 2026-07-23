// lib/parseChat.ts
// Parses a WhatsApp-exported .txt chat into structured messages.
// WhatsApp export line format (varies by locale, this covers the two common ones):
// 12/05/2026, 10:42 AM - Career Counselor: Hi, hope you're doing well!
// [12/05/26, 10:42:03 AM] Career Counselor: Hi, hope you're doing well!

export interface ParsedMessage {
  index: number;
  timestamp: string | null;
  sender: string;
  text: string;
}

const LINE_PATTERNS = [
  // 12/05/2026, 10:42 AM - Sender: text
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s+(\d{1,2}:\d{2}(?:\s?[APap][Mm])?)\s*-\s*([^:]+):\s(.*)$/,
  // [12/05/26, 10:42:03 AM] Sender: text
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),\s+(\d{1,2}:\d{2}:\d{2}\s?[APap][Mm])\]\s*([^:]+):\s(.*)$/,
];

export function parseWhatsAppChat(raw: string): ParsedMessage[] {
  const lines = raw.split(/\r?\n/);
  const messages: ParsedMessage[] = [];
  let current: ParsedMessage | null = null;
  let idx = 0;

  for (const line of lines) {
    if (!line.trim()) continue;

    let matched = false;
    for (const pattern of LINE_PATTERNS) {
      const m = line.match(pattern);
      if (m) {
        const [, date, time, sender, text] = m;
        if (current) messages.push(current);
        current = {
          index: idx++,
          timestamp: `${date} ${time}`,
          sender: sender.trim(),
          text: text.trim(),
        };
        matched = true;
        break;
      }
    }

    // Continuation of a multi-line message (no timestamp prefix)
    if (!matched && current) {
      current.text += "\n" + line.trim();
    }
  }
  if (current) messages.push(current);

  return messages;
}

// Formats parsed messages into a numbered transcript for the LLM prompt,
// so findings can cite exact message indices.
export function formatTranscript(messages: ParsedMessage[]): string {
  return messages
    .map((m) => `[${m.index}] (${m.timestamp ?? "?"}) ${m.sender}: ${m.text}`)
    .join("\n");
}
