import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { getSkill, listSkills } from "../skills.ts";

test("skill catalog reads only top-level metadata and keeps Markdown body", (t) => {
  const root = mkdtempSync(join(tmpdir(), "indexnya-content-"));
  const saved = process.env.INDEXNYA_DATA_DIR;
  t.after(() => {
    if (saved === undefined) delete process.env.INDEXNYA_DATA_DIR;
    else process.env.INDEXNYA_DATA_DIR = saved;
    rmSync(root, { recursive: true, force: true });
  });
  process.env.INDEXNYA_DATA_DIR = root;
  const dir = join(root, "skills", "content-verify");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), [
    "\uFEFF---", "name: content-verify", "title: 'Sample: A'", "description: >-",
    "  Local", "  verification", "info:", "  name: nested", "---", "# Sample",
  ].join("\r\n"));
  const row = getSkill("content-verify");
  assert.equal(row?.title, "Sample: A");
  assert.equal(row?.description, "Local verification");
  assert.equal(row?.content, "# Sample");
  assert.equal(listSkills().find(item => item.name === "content-verify")?.description, row.description);
});
