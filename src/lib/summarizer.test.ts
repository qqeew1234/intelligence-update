import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildOfficialItem,
  DEFAULT_OPENROUTER_RUMOR_MODEL,
  evaluateRumorBatch,
  GEMINI_RUMOR_EVAL_ENABLED,
  getRumorEvaluatorInfo,
  OPENROUTER_API_URL,
  resolveOpenRouterFreeModel,
} from "./summarizer";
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

const rumorSource: SourceConfig = {
  id: "testingcatalog",
  name: "TestingCatalog",
  vendor: "Industry",
  url: "https://www.testingcatalog.com/rss/",
  type: "rss",
  domain: "ai",
  track: "rumor",
  defaultAudiences: ["developer", "general"],
  defaultCategory: "new_feature",
  enabled: true,
};

async function withEnv(
  overrides: Record<string, string | undefined>,
  fn: () => Promise<void>
) {
  const previous = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  try {
    await fn();
  } finally {
    for (const [key, value] of previous.entries()) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

test("resolveOpenRouterFreeModel enforces free-only models and coerces openrouter/auto or paid slugs", () => {
  assert.equal(resolveOpenRouterFreeModel(undefined), DEFAULT_OPENROUTER_RUMOR_MODEL);
  assert.equal(resolveOpenRouterFreeModel(""), DEFAULT_OPENROUTER_RUMOR_MODEL);
  assert.equal(resolveOpenRouterFreeModel("openrouter/auto"), DEFAULT_OPENROUTER_RUMOR_MODEL);
  assert.equal(resolveOpenRouterFreeModel("openrouter/free"), "openrouter/free");
  assert.equal(
    resolveOpenRouterFreeModel("google/gemma-4-26b-a4b-it:free"),
    "google/gemma-4-26b-a4b-it:free"
  );
  assert.equal(resolveOpenRouterFreeModel("openai/gpt-4o"), DEFAULT_OPENROUTER_RUMOR_MODEL);
});

test("legacy Gemini evaluation is disabled when only GEMINI_API_KEY is configured", async () => {
  assert.equal(GEMINI_RUMOR_EVAL_ENABLED, false);

  const originalFetch = globalThis.fetch;
  let fetchCalled = false;
  globalThis.fetch = (async () => {
    fetchCalled = true;
    throw new Error("fetch should not be called when Gemini is disabled and OpenRouter key is absent");
  }) as typeof fetch;

  try {
    await withEnv(
      {
        OPENROUTER_API_KEY: undefined,
        OPENROUTER_RUMOR_MODEL: undefined,
        GEMINI_API_KEY: "test-gemini-key",
      },
      async () => {
        const info = await getRumorEvaluatorInfo();
        assert.deepEqual(info, {
          mode: "rule",
          model: DEFAULT_OPENROUTER_RUMOR_MODEL,
        });

        const result = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: candidate(
                "Spotted new feature flag for upcoming model",
                "Hidden UI strings spotted in web client."
              ),
            },
          ],
          true
        );

        assert.equal(fetchCalled, false);
        assert.equal(result.llmEvaluatedCount, 0);
        assert.equal(result.geminiEvaluatedCount, 0);
        assert.equal(result.modelUsed, null);
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0].evaluatedBy, "rule");
        assert.equal(result.items[0].rumor?.evaluatedBy, "rule");
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("getRumorEvaluatorInfo prefers OpenRouter free router even when GEMINI_API_KEY is also set", async () => {
  await withEnv(
    {
      OPENROUTER_API_KEY: "test-openrouter-key",
      OPENROUTER_RUMOR_MODEL: "openrouter/auto",
      GEMINI_API_KEY: "test-gemini-key",
    },
    async () => {
      const info = await getRumorEvaluatorInfo();
      assert.deepEqual(info, {
        mode: "openrouter",
        model: "openrouter/free",
      });
    }
  );
});

test("evaluateRumorBatch routes through openrouter/free with max_price=0 and records routed model", async () => {
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; body: Record<string, unknown> }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    requests.push({ url, body });

    return new Response(
      JSON.stringify({
        model: "nvidia/nemotron-3.5-lightning:free",
        choices: [
          {
            message: {
              content: JSON.stringify({
                items: [
                  {
                    id: "rumor-1",
                    is_relevant: true,
                    duplicateOfId: "",
                    vendor: "OpenAI",
                    headline: "OpenAI web client tests new agent workspace flag",
                    summary: [
                      "Feature flag discovered in production JS bundle.",
                      "Points to staged rollout for multi-step workspace tasks.",
                    ],
                    importance: "minor",
                    audiences: ["developer", "general"],
                    category: "new_feature",
                    rumorType: "unreleased_leak",
                    credibility: "high",
                    credibilityScore: 82,
                    evidenceBasis: "code_or_ui_artifact",
                    claim: "OpenAI is testing a new agent workspace feature in its web client.",
                    impact: "Could streamline multi-step workflows if released broadly.",
                    evidenceSummary: "Verifiable client-side feature flag strings observed.",
                    caveat: "Staged flags may change or be removed before launch.",
                  },
                ],
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    await withEnv(
      {
        OPENROUTER_API_KEY: "test-openrouter-key",
        OPENROUTER_RUMOR_MODEL: "openrouter/auto",
        GEMINI_API_KEY: "test-gemini-key",
      },
      async () => {
        const result = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: {
                ...candidate("Spotted agent workspace flag", "JS bundle contains workspace flag"),
                externalId: "rumor-1",
              },
            },
          ],
          true
        );

        assert.equal(requests.length, 1);
        assert.equal(requests[0].url, OPENROUTER_API_URL);
        assert.equal(requests[0].body.model, "openrouter/free");
        assert.deepEqual(requests[0].body.provider, {
          max_price: { prompt: 0, completion: 0 },
        });
        assert.equal(result.llmEvaluatedCount, 1);
        assert.equal(result.geminiEvaluatedCount, 0);
        assert.equal(result.modelUsed, "nvidia/nemotron-3.5-lightning:free");
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0].evaluatedBy, "openrouter");
        assert.equal(result.items[0].rumor?.evaluatedBy, "openrouter");
        assert.equal(result.items[0].rumor?.model, "nvidia/nemotron-3.5-lightning:free");
        assert.equal(result.items[0].rumor?.credibilityScore, 82);
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("evaluateRumorBatch retries with json_object when json_schema returns 400 while preserving max_price=0", async () => {
  const originalFetch = globalThis.fetch;
  const responseFormats: string[] = [];
  const providers: unknown[] = [];

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      response_format?: { type?: string };
      provider?: unknown;
    };
    responseFormats.push(body.response_format?.type ?? "");
    providers.push(body.provider);

    if (responseFormats.length === 1) {
      return new Response(JSON.stringify({ error: { message: "json_schema unsupported" } }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        model: "google/gemma-4-26b-a4b-it:free",
        choices: [
          {
            message: {
              content:
                '```json\n{"items":[{"id":"rumor-2","is_relevant":true,"duplicateOfId":"","vendor":"Google","headline":"Gemma 4 quantization test spotted","summary":["Early benchmark log surfaced."],"importance":"minor","audiences":["developer"],"category":"research","rumorType":"community_buzz","credibility":"medium","credibilityScore":64,"evidenceBasis":"single_source","claim":"New quantization test observed.","impact":"Could improve local inference efficiency.","evidenceSummary":"Single community report.","caveat":"Awaiting official confirmation."}]}\n```',
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    await withEnv(
      {
        OPENROUTER_API_KEY: "test-openrouter-key",
        OPENROUTER_RUMOR_MODEL: "openrouter/free",
      },
      async () => {
        const result = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: {
                ...candidate("Gemma 4 quantization test", "Community benchmark post"),
                externalId: "rumor-2",
              },
            },
          ],
          true
        );

        assert.deepEqual(responseFormats, ["json_schema", "json_object"]);
        assert.deepEqual(providers, [
          { max_price: { prompt: 0, completion: 0 } },
          { max_price: { prompt: 0, completion: 0 } },
        ]);
        assert.equal(result.llmEvaluatedCount, 1);
        assert.equal(result.modelUsed, "google/gemma-4-26b-a4b-it:free");
        assert.equal(result.items[0].evaluatedBy, "openrouter");
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
