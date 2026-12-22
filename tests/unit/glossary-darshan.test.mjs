import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const readPart = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, "extension", "data", name), "utf8"));
const parts = [readPart("glossary-1.json"), readPart("glossary-2.json")];
const names = parts.flatMap((part) => part.names || []);

test("glossary carries the darshan name in its lowercase form", () => {
  const entries = names.filter((entry) => entry.id === "darshan");
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].en, ["Darshan"]);
  assert.deepEqual(entries[0].ru, ["даршан"]);
  assert.deepEqual(entries[0].ruForms, ["даршан"]);
  assert.equal(entries[0].type, "name");
  assert.equal(entries[0].count, 1);
});

test("the fae entry indexes both lowercase alvy forms", () => {
  const entries = names.filter((entry) => entry.id === "fae");
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].en, ["Fae"]);
  assert.deepEqual(entries[0].ru, ["Альвы"]);
  assert.deepEqual(entries[0].ruForms, ["альвы", "альва"]);
});
