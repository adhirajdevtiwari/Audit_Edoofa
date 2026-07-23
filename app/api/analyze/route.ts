// app/api/analyze/route.ts
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { parseWhatsAppChat, formatTranscript } from "@/lib/parseChat";
import { buildAuditPrompt, AuditResult } from "@/lib/prompt";
import { pushFindingsToSheet } from "@/lib/sheets";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files.length) {
      return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const results: AuditResult[] = [];

for (const file of files) {
  const raw = await file.text();
  const messages = parseWhatsAppChat(raw);
  const transcript = formatTranscript(messages);
  const prompt = buildAuditPrompt(transcript, file.name);

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });
  const text = response.text ?? "";
      // Strip accidental markdown fences before parsing
      const cleaned = text.replace(/```json|```/g, "").trim();

      let parsed: AuditResult;
      try {
        parsed = JSON.parse(cleaned);
      } catch (e) {
        parsed = { conversation: file.name, findings: [] };
        console.error("Failed to parse Gemini response for", file.name, e);
      }

      results.push(parsed);
    }

    // Push to Google Sheet (non-blocking failure — don't lose the report if sheets fails)
 let sheetsError: string | null = null;
try {
  await pushFindingsToSheet(results);
} catch (e: any) {
  console.error("Sheets push failed:", e);
  sheetsError = e?.message ?? String(e);
}

return NextResponse.json({ results, sheetsError }); 
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message ?? "Unknown error" }, { status: 500 });
  }
}
