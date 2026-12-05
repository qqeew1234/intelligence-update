import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildOfficialItem } from "./summarizer";
import type { RawCandidate, SourceConfig } from "./types";

const source: SourceConfig = {
  id: "llama-cpp",
  name: "llama.cpp",
  vendor: "llama.cpp",
  url: "https://github.com/ggml-org/llama.cpp/releases.atom",
  type: "atom",
  domain: "ai",
  track: "official",
  defaultAudiences: ["developer"],
  defaultCategory: "bugfix",
  enabled: true,
};

function candidate(title: string, rawText: string): RawCandidate {
  return {
    externalId: title,
    title,
    url: "https://example.com/release",
    publishedAt: "2026-12-04T10:00:00.000Z",
    rawText,
    contentHash: "fixture",
  };
}

test("buildOfficialItem strips release-note boilerplate from summaries", () => {
  const rawText = readFileSync(
    new URL("../../tests/fixtures/raw-text/llama-cpp.txt", import.meta.url),
    "utf8"
  );
  const item = buildOfficialItem(source, candidate("llama.cpp b12974", rawText));

  assert.equal(item.isPrerelease, false);
  assert.equal(item.devImpact, undefined);
  assert.equal(item.summary.length, 1);
  assert.match(item.summary[0], /^Fix long-running inference requests/);
  assert.doesNotMatch(item.summary[0], /Co-authored-by|Signed-off-by|https?:|Updated dependencies/);
});

test("buildOfficialItem leaves summaries empty when only placeholders remain", () => {
  const rawText = readFileSync(
    new URL("../../tests/fixtures/raw-text/hf-blog-empty.txt", import.meta.url),
    "utf8"
  );
  const item = buildOfficialItem(source, candidate("Hugging Face Blog", rawText));
  assert.deepEqual(item.summary, []);
});

test("buildOfficialItem demotes pre-release builds to patch importance", () => {
  const item = buildOfficialItem(
    source,
    candidate("v0.40.21-rc0", "Added a new sampling backend for long context inference")
  );
  assert.equal(item.isPrerelease, true);
  assert.equal(item.importance, "patch");
});
