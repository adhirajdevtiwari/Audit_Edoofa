// Tests for lib/framework.ts and lib/prompt.ts, using Node's built-in test runner.
// Works on Node 18.17+ (the minimum Next.js 14 supports). The repo's own
// "typescript" devDependency compiles the two files in memory.
//
// Run from the repo root (after npm install):  npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (name) => readFileSync(new URL(`../lib/${name}`, import.meta.url), "utf8");
const compile = (source) =>
  ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
  }).outputText;

// prompt.ts imports "./framework", which cannot be resolved from an in-memory
// module. So drop that import line and put both compiled files in one module.
const framework = compile(read("framework.ts"));
const prompt = compile(read("prompt.ts")).replace(
  /import \{ frameworkAsPromptBlock \} from "\.\/framework";\n/,
  ""
);
const mod = await import(
  "data:text/javascript;base64," +
    Buffer.from(framework + "\n" + prompt).toString("base64")
);
const { AUDIT_FRAMEWORK, frameworkAsPromptBlock, buildAuditPrompt } = mod;

test("framework has unique category keys", () => {
  const keys = AUDIT_FRAMEWORK.map((c) => c.key);
  assert.ok(keys.length > 0);
  assert.equal(new Set(keys).size, keys.length);
});

test("every category has a name, a definition and a reason it matters", () => {
  for (const c of AUDIT_FRAMEWORK) {
    for (const field of ["key", "name", "measures", "whyItMatters"]) {
      assert.ok(
        typeof c[field] === "string" && c[field].trim().length > 0,
        `${c.key || "category"} is missing ${field}`
      );
    }
  }
});

test("category keys are lowercase snake_case, safe to use as sheet values", () => {
  for (const c of AUDIT_FRAMEWORK) {
    assert.match(c.key, /^[a-z]+(_[a-z]+)*$/);
  }
});

test("frameworkAsPromptBlock has one line per category", () => {
  const lines = frameworkAsPromptBlock().split("\n");
  assert.equal(lines.length, AUDIT_FRAMEWORK.length);
  AUDIT_FRAMEWORK.forEach((c, i) => {
    assert.ok(lines[i].startsWith(`- ${c.key} ("${c.name}")`));
  });
});

test("buildAuditPrompt includes the conversation label and the transcript", () => {
  const p = buildAuditPrompt("[0] (12/05/2026 10:42 AM) A: hello", "chat1.txt");
  assert.ok(p.includes("CONVERSATION LABEL: chat1.txt"));
  assert.ok(p.includes('"conversation": "chat1.txt"'));
  assert.ok(p.trimEnd().endsWith("[0] (12/05/2026 10:42 AM) A: hello"));
});

test("buildAuditPrompt lists every category key the model may use", () => {
  const p = buildAuditPrompt("", "x.txt");
  for (const c of AUDIT_FRAMEWORK) {
    assert.ok(p.includes(c.key), `prompt is missing category ${c.key}`);
  }
});

test("buildAuditPrompt asks for every field the app reads from a finding", () => {
  // app/page.tsx and lib/sheets.ts read these fields from the model's JSON.
  const p = buildAuditPrompt("", "x.txt");
  for (const field of [
    "category", "title", "message_indices", "severity",
    "issue", "why_it_matters", "evidence_quote",
  ]) {
    assert.ok(p.includes(`"${field}"`), `prompt does not ask for ${field}`);
  }
});
