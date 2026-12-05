import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPrereleaseVersion } from "./prerelease";

interface ClassificationCase {
  title: string;
  prerelease: boolean;
}

const cases = JSON.parse(
  readFileSync(new URL("../../tests/fixtures/classification-cases.json", import.meta.url), "utf8")
) as ClassificationCase[];

test("isPrereleaseVersion classifies fixture titles", () => {
  for (const item of cases) {
    assert.equal(
      isPrereleaseVersion(item.title),
      item.prerelease,
      `unexpected prerelease result for ${item.title}`
    );
  }
});

test("stable llama.cpp build numbers are not treated as pre-releases", () => {
  assert.equal(isPrereleaseVersion("llama.cpp b12974"), false);
  assert.equal(isPrereleaseVersion("llama.cpp b12974", "build 12974"), false);
});

test("version suffixes and nightly labels are detected", () => {
  assert.equal(isPrereleaseVersion("v0.40.21-rc0"), true);
  assert.equal(isPrereleaseVersion("Codex CLI 0.14.0-alpha.9"), true);
  assert.equal(isPrereleaseVersion("Gemini CLI nightly"), true);
});

test("release candidates glued to the version are detected", () => {
  assert.equal(isPrereleaseVersion("v1.4.0rc4"), true);
  assert.equal(isPrereleaseVersion("v1.4.0rc2.post1: [TRTLLM-17383] fix"), true);
  assert.equal(isPrereleaseVersion("TensorRT-LLM 1.2.3rc1"), true);
});

test("words that merely contain rc are not treated as release candidates", () => {
  assert.equal(isPrereleaseVersion("src4 refactor"), false);
  assert.equal(isPrereleaseVersion("Force 4 release"), false);
});
