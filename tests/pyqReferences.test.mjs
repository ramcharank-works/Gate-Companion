import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/features/practice/pyqReferences.ts", import.meta.url), "utf8");

const references = [...source.matchAll(
  /ref\("(2026-(?:cs1|cs2)-[^"]+-q(\d+))", "([^"]+)", 2026, (\d+), (\d+), "(MCQ|MSQ|NAT)", ([12]), "([^"]+)", "(CS-1|CS-2)"\)/g,
)].map((match) => ({
  id: match[1],
  idQuestionNumber: Number(match[2]),
  topic: match[3],
  questionNumber: Number(match[4]),
  pdfPage: Number(match[5]),
  type: match[6],
  marks: Number(match[7]),
  concept: match[8],
  paper: match[9],
}));

test("2026 source index contains the approved 64 selected references across 34 topic groups", () => {
  assert.equal(references.length, 64);
  assert.equal(new Set(references.map((item) => item.topic)).size, 34);
});

test("every 2026 source link points to the question number encoded in its stable ID", () => {
  const mismatches = references.filter((item) => item.idQuestionNumber !== item.questionNumber);
  assert.deepEqual(mismatches, []);
});

test("2026 source references have valid PDF pages, question types, marks, and unique paper/question pairs", () => {
  assert.ok(references.every((item) => item.pdfPage > 0 && item.topic.length > 0 && item.concept.length > 0));
  assert.ok(references.every((item) => ["MCQ", "MSQ", "NAT"].includes(item.type)));
  assert.ok(references.every((item) => item.marks === 1 || item.marks === 2));
  const keys = references.map((item) => `${item.paper}:${item.questionNumber}`);
  assert.equal(new Set(keys).size, keys.length);
});
