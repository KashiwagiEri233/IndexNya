import test from "node:test";
import assert from "node:assert/strict";
import { literatureError, LITERATURE_MAX_SIZE } from "../../lib/literature-upload.ts";
import { extractText, literatureTitle } from "../literature.ts";

test("literature picker, drop and server use the same limits", () => {
  const file = { name: "Z.PDF", type: "", size: LITERATURE_MAX_SIZE };
  assert.equal(literatureError(file), null);
  assert.ok(literatureError({ ...file, size: file.size + 1 }));
  assert.ok(literatureError({ ...file, size: 0 }));
  assert.ok(literatureError({ ...file, name: "a.md.exe" }));
});

test("Markdown imports prefer a scalar title without rewriting the source", () => {
  const source = "\uFEFF---\r\ntitle: 'A: B'\r\n---\r\n# Text";
  const { text } = extractText("a.MD", Buffer.from(source));
  assert.equal(text, source);
  assert.equal(literatureTitle("a.MD", text), "A: B");
  assert.equal(literatureTitle("a.txt", text), "a");
  assert.equal(literatureTitle("a.markdown", "---\ntitle: [oops\n---\n"), "a");
});
