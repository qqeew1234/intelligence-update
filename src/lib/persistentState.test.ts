import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseStringArray } from "./persistentState";

describe("parseStringArray", () => {
  test("returns null for absent values", () => {
    assert.equal(parseStringArray(null), null);
    assert.equal(parseStringArray(""), null);
  });

  test("parses a stored string array", () => {
    assert.deepEqual(parseStringArray('["OpenAI","AMD"]'), ["OpenAI", "AMD"]);
  });

  test("drops non-string entries and rejects non-arrays / invalid JSON", () => {
    assert.deepEqual(parseStringArray('["OpenAI",42,null]'), ["OpenAI"]);
    assert.equal(parseStringArray('{"a":1}'), null);
    assert.equal(parseStringArray("not json"), null);
  });
});
