// lib/sheets.ts
import { google } from "googleapis";
import type { AuditResult } from "./prompt";

// Requires env vars:
// GOOGLE_SERVICE_ACCOUNT_EMAIL
// GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY  (with \n escaped, see .env.example)
// GOOGLE_SHEET_ID  (share the sheet with the service account email, Editor access)

export async function pushFindingsToSheet(results: AuditResult[]) {
  const auth = new google.auth.JWT(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    undefined,
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    ["https://www.googleapis.com/auth/spreadsheets"]
  );

  const sheets = google.sheets({ version: "v4", auth });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID!;
  const sheetName = "Findings";

  // Ensure header row exists (only runs the check, doesn't wipe existing data)
  const header = [
    "Conversation",
    "Category",
    "Title",
    "Severity",
    "Message Indices",
    "Issue",
    "Why It Matters",
    "Evidence (paraphrased)",
  ];

  const rows: (string | number)[][] = [];
  for (const result of results) {
    for (const f of result.findings) {
      rows.push([
        result.conversation,
        f.category,
        f.title,
        f.severity,
        f.message_indices.join(", "),
        f.issue,
        f.why_it_matters,
        f.evidence_quote,
      ]);
    }
  }

  // Check if header already present; if not, write it first
  const existing = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A1:A1`,
  }).catch(() => null);

  if (!existing?.data?.values?.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!A1`,
      valueInputOption: "RAW",
      requestBody: { values: [header] },
    });
  }

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows },
  });
}
