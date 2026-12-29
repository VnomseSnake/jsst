import { test } from "node:test";
import assert from "node:assert/strict";
import { toTypeScript, validator, infer } from "../src/index.js";

test("infers nested object + array of objects with optional fields", () => {
  const ts = toTypeScript({ id: 1, name: "a", tags: [{ label: "x" }, { label: "y", hot: true }] }, "User");
  assert.match(ts, /export interface User/);
  assert.match(ts, /id: number;/);
  assert.match(ts, /hot\?: boolean;/);
});

test("validator accepts matching and rejects mismatching data", () => {
  const v = validator({ id: 1, items: [{ price: 9.9 }] });
  assert.equal(v({ id: 2, items: [{ price: 1 }, { price: 2 }] }).ok, true);
  const bad = v({ id: "x", items: [{}] });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 2);
});

test("union types from mixed arrays", () => {
  assert.match(toTypeScript({ v: [1, "a", null] }), /number \| string \| null/);
  assert.equal(infer(null).kind, "null");
});
