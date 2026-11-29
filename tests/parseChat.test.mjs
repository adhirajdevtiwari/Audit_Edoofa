// Tests for lib/parseChat.ts, using Node's built-in test runner.
// Works on Node 18.17+ (the minimum Next.js 14 supports), no extra packages:
// the repo's own "typescript" devDependency compiles parseChat.ts in memory,
// so the tests do not depend on Node being able to run .ts files itself.
//
// Run from the repo root (after npm install):  npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Compile lib/parseChat.ts to plain JavaScript and import it from memory.
const source = readFileSync(new URL("../lib/parseChat.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const { parseWhatsAppChat, formatTranscript } = await import(
  "data:text/javascript;base64," + Buffer.from(outputText).toString("base64")
);

test("parses the 'date, time - Sender: text' export format", () => {
  const raw = "12/05/2026, 10:42 AM - Career Counselor: Hi, hope you're doing well!";
  const [msg] = parseWhatsAppChat(raw);
  assert.deepEqual(msg, {
    index: 0,
    timestamp: "12/05/2026 10:42 AM",
    sender: "Career Counselor",
    text: "Hi, hope you're doing well!",
  });
});

test("parses the '[date, time] Sender: text' export format", () => {
  const raw = "[12/05/26, 10:42:03 AM] Student: Thanks for the call";
  const [msg] = parseWhatsAppChat(raw);
  assert.equal(msg.timestamp, "12/05/26 10:42:03 AM");
  assert.equal(msg.sender, "Student");
  assert.equal(msg.text, "Thanks for the call");
});

test("joins multi-line messages and handles Windows line endings", () => {
  const raw = [
    "12/05/2026, 10:42 AM - Student: First line",
    "second line of the same message",
    "12/05/2026, 10:43 AM - Counselor: Reply",
  ].join("\r\n");
  const msgs = parseWhatsAppChat(raw);
  assert.equal(msgs.length, 2);
  assert.equal(msgs[0].text, "First line\nsecond line of the same message");
  assert.equal(msgs[1].sender, "Counselor");
});

test("indexes messages 0, 1, 2 in order", () => {
  const raw = [
    "12/05/2026, 10:42 AM - A: one",
    "12/05/2026, 10:43 AM - B: two",
    "12/05/2026, 10:44 AM - A: three",
  ].join("\n");
  assert.deepEqual(parseWhatsAppChat(raw).map((m) => m.index), [0, 1, 2]);
});

test("skips blank lines and ignores text before the first message", () => {
  const raw = "stray header line\n\n12/05/2026, 10:42 AM - A: hello\n\n";
  const msgs = parseWhatsAppChat(raw);
  assert.equal(msgs.length, 1);
  assert.equal(msgs[0].text, "hello");
});

test("empty input gives an empty list", () => {
  assert.deepEqual(parseWhatsAppChat(""), []);
});

test("formatTranscript numbers each message for the prompt", () => {
  const msgs = parseWhatsAppChat(
    "12/05/2026, 10:42 AM - A: hi\n12/05/2026, 10:43 AM - B: yo"
  );
  assert.equal(
    formatTranscript(msgs),
    "[0] (12/05/2026 10:42 AM) A: hi\n[1] (12/05/2026 10:43 AM) B: yo"
  );
});
