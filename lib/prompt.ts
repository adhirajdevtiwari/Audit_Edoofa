// lib/prompt.ts
import { frameworkAsPromptBlock } from "./framework";

export function buildAuditPrompt(transcript: string, conversationLabel: string): string {
  return `You are auditing a counsellor-family WhatsApp conversation for Edoofa, an education
placement company. You are given the FULL conversation with numbered messages so you can
detect patterns that span multiple messages, not just single-message flags.

CONVERSATION LABEL: ${conversationLabel}

AUDIT CATEGORIES (use these exact keys, do not invent new ones):
${frameworkAsPromptBlock()}

INSTRUCTIONS:
- A finding does not need to map to one message. Prioritize findings that only become visible
  across several messages: an early promise contradicted later, a tone shift after a specific
  point, a question that was asked and never answered.
- For every finding, cite the exact message indices (the [N] numbers) it is based on.
- Assign a severity: "High", "Medium", or "Low".
- Do not pad the list. If a category has no genuine finding in this conversation, omit it.
- Be specific in the rationale — name what was said, not a generic description.

Return ONLY valid JSON, no markdown fences, no preamble, matching exactly this shape:
{
  "conversation": "${conversationLabel}",
  "findings": [
    {
      "category": "one of the category keys above",
      "title": "short finding title",
      "message_indices": [array of integers],
      "severity": "High" | "Medium" | "Low",
      "issue": "what the issue is",
      "why_it_matters": "why this matters for Edoofa specifically",
      "evidence_quote": "short paraphrase (not verbatim) of the relevant exchange"
    }
  ]
}

TRANSCRIPT:
${transcript}`;
}

export interface Finding {
  category: string;
  title: string;
  message_indices: number[];
  severity: "High" | "Medium" | "Low";
  issue: string;
  why_it_matters: string;
  evidence_quote: string;
}

export interface AuditResult {
  conversation: string;
  findings: Finding[];
}
