import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildOfficialItem,
  callLlmJsonBatch,
  classifyGeminiError,
  DEFAULT_GEMINI_FALLBACK_MODELS,
  DEFAULT_OPENROUTER_FALLBACK_MODELS,
  DEFAULT_OPENROUTER_RUMOR_MODEL,
  evaluateRumorBatch,
  getRumorEvaluatorInfo,
  OPENROUTER_API_URL,
  OPENROUTER_AUTO_FREE_MODEL,
  resolveGeminiFallbackModels,
  resolveOpenRouterFallbackModels,
  resolveOpenRouterFreeModel,
} from "./summarizer";
import {
  createMemoryGeminiQuotaStore,
  getNextPacificMidnightMs,
} from "./geminiQuota";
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

function sampleEvalItem(id: string, headline = "Synthesized headline") {
  return {
    id,
    is_relevant: true,
    duplicateOfId: "",
    vendor: "OpenAI",
    headline,
    summary: ["Concrete synthesized point 1.", "Concrete synthesized point 2."],
    importance: "minor",
    audiences: ["developer", "general"],
    category: "new_feature",
    rumorType: "unreleased_leak",
    credibility: "high",
    credibilityScore: 82,
    evidenceBasis: "code_or_ui_artifact",
    claim: "Core unconfirmed claim.",
    impact: "Why it matters.",
    evidenceSummary: "Verifiable client-side artifact observed.",
    caveat: "Awaiting official confirmation.",
  };
}

function makeSseResponse(lines: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(`${line}\n`));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "text/event-stream" },
  });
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
  // Gemini keys are cleared by default so OpenRouter-only tests stay
  // deterministic regardless of the developer's shell environment.
  const allOverrides: Record<string, string | undefined> = {
    GEMINI_API_KEY: undefined,
    GEMINI_RUMOR_MODELS: undefined,
    GEMINI_RUMOR_MODEL: undefined,
    ...overrides,
  };
  const previous = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(allOverrides)) {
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

function makeFakeGeminiClient(calls: string[]) {
  return {
    interactions: {
      create: async (params: any) => {
        calls.push(params.model);
        const input = JSON.parse(params.input) as { candidates: Array<{ id: string }> };
        const items = input.candidates.map((c) => sampleEvalItem(c.id));
        return { output_text: JSON.stringify({ items }) };
      },
    },
  };
}

function geminiEntry(id: string) {
  return {
    source: rumorSource,
    candidate: {
      ...candidate(`Candidate ${id}`, `Body for ${id}`),
      externalId: id,
    },
  };
}

test("resolveOpenRouterFreeModel enforces free-only models and allows stealth/tinsel-alpha", () => {
  assert.equal(resolveOpenRouterFreeModel(undefined), OPENROUTER_AUTO_FREE_MODEL);
  assert.equal(resolveOpenRouterFreeModel(""), OPENROUTER_AUTO_FREE_MODEL);
  assert.equal(resolveOpenRouterFreeModel("openrouter/auto"), OPENROUTER_AUTO_FREE_MODEL);
  assert.equal(resolveOpenRouterFreeModel("openrouter/free"), "openrouter/free");
  assert.equal(resolveOpenRouterFreeModel("stealth/tinsel-alpha"), "stealth/tinsel-alpha");
  assert.equal(
    resolveOpenRouterFreeModel("google/gemma-4-26b-a4b-it:free"),
    "google/gemma-4-26b-a4b-it:free"
  );
  assert.equal(resolveOpenRouterFreeModel("openai/gpt-4o"), OPENROUTER_AUTO_FREE_MODEL);
});

test("resolveOpenRouterFallbackModels prioritizes specified free models and keeps openrouter/free last", () => {
  assert.deepEqual(resolveOpenRouterFallbackModels(), [
    "stealth/tinsel-alpha",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "openrouter/free",
  ]);
  assert.deepEqual(DEFAULT_OPENROUTER_FALLBACK_MODELS, [
    "stealth/tinsel-alpha",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "openrouter/free",
  ]);

  assert.deepEqual(
    resolveOpenRouterFallbackModels(
      "openrouter/free, openai/gpt-4o, stealth/tinsel-alpha, nvidia/nemotron-3.5-super-vl:free, stealth/tinsel-alpha"
    ),
    ["stealth/tinsel-alpha", "nvidia/nemotron-3.5-super-vl:free", "openrouter/free"]
  );
});

test("Gemini evaluation is enabled when GEMINI_API_KEY is configured", async () => {
  const calls: string[] = [];
  await withEnv(
    {
      OPENROUTER_API_KEY: undefined,
      OPENROUTER_RUMOR_MODELS: undefined,
      OPENROUTER_RUMOR_MODEL: undefined,
      GEMINI_API_KEY: "test-gemini-key",
    },
    async () => {
      const info = await getRumorEvaluatorInfo();
      assert.deepEqual(info, {
        mode: "gemini",
        model: DEFAULT_GEMINI_FALLBACK_MODELS[0],
        fallbackModels: [...DEFAULT_GEMINI_FALLBACK_MODELS],
      });

      const result = await evaluateRumorBatch(
        [geminiEntry("rumor-gemini-1")],
        true,
        [],
        "ai",
        {
          geminiClient: makeFakeGeminiClient(calls),
          geminiQuotaStore: createMemoryGeminiQuotaStore(),
          sleep: async () => {},
        }
      );

      assert.deepEqual(calls, ["gemini-4-hydrogen"]);
      assert.equal(result.llmEvaluatedCount, 1);
      assert.equal(result.geminiEvaluatedCount, 1);
      assert.equal(result.modelUsed, "gemini-4-hydrogen");
      assert.equal(result.items[0].evaluatedBy, "gemini");
      assert.equal(result.items[0].rumor?.evaluatedBy, "gemini");
      assert.equal(result.items[0].rumor?.model, "gemini-4-hydrogen");
    }
  );
});

test("getRumorEvaluatorInfo prefers Gemini chain when both keys are set", async () => {
  await withEnv(
    {
      OPENROUTER_API_KEY: "test-openrouter-key",
      OPENROUTER_RUMOR_MODELS: undefined,
      OPENROUTER_RUMOR_MODEL: undefined,
      GEMINI_API_KEY: "test-gemini-key",
    },
    async () => {
      const info = await getRumorEvaluatorInfo();
      assert.deepEqual(info, {
        mode: "gemini",
        model: "gemini-4-hydrogen",
        fallbackModels: [...DEFAULT_GEMINI_FALLBACK_MODELS],
      });
    }
  );
});

test("getRumorEvaluatorInfo uses OpenRouter only when no Gemini key is set", async () => {
  await withEnv(
    {
      OPENROUTER_API_KEY: "test-openrouter-key",
      OPENROUTER_RUMOR_MODELS: undefined,
      OPENROUTER_RUMOR_MODEL: undefined,
      GEMINI_API_KEY: undefined,
    },
    async () => {
      const info = await getRumorEvaluatorInfo();
      assert.deepEqual(info, {
        mode: "openrouter",
        model: "stealth/tinsel-alpha",
        fallbackModels: [...DEFAULT_OPENROUTER_FALLBACK_MODELS],
      });
    }
  );
});

test("resolveGeminiFallbackModels defaults to the quota-aware chain and always ends with Lite", () => {
  assert.deepEqual(resolveGeminiFallbackModels(), [
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
  ]);
  assert.deepEqual(
    resolveGeminiFallbackModels("gemini-3.8-flash, gemini-4-hydrogen, gemini-3.8-flash"),
    ["gemini-3.8-flash", "gemini-4-hydrogen", "gemini-3.5-flash-lite"]
  );
  // Legacy single-model env holding the old Lite default must not pin the chain.
  assert.deepEqual(
    resolveGeminiFallbackModels(undefined, "gemini-3.5-flash-lite"),
    [...DEFAULT_GEMINI_FALLBACK_MODELS]
  );
  assert.deepEqual(resolveGeminiFallbackModels(undefined, "gemini-3.1-flash-lite"), [
    "gemini-3.1-flash-lite",
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
  ]);
  assert.deepEqual(resolveGeminiFallbackModels("gpt-4o, gemini-3.6-flash"), [
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
  ]);
});

test("classifyGeminiError distinguishes daily quota from burst rate limits", () => {
  const daily = Object.assign(
    new Error(
      "Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, quotaId: GenerateRequestsPerDayPerProjectPerModel-FreeTier (quota_exceeded)"
    ),
    { status: 429 }
  );
  const dailyInfo = classifyGeminiError(daily);
  assert.equal(dailyInfo.status, 429);
  assert.equal(dailyInfo.rateLimitKind, "daily-quota");

  const burst = Object.assign(
    new Error("Please retry in 13.5s. RATE_LIMIT_EXCEEDED"),
    { status: 429 }
  );
  const burstInfo = classifyGeminiError(burst);
  assert.equal(burstInfo.rateLimitKind, "burst");
  assert.equal(burstInfo.retryDelayMs, 13500);

  const retryInfo = Object.assign(new Error("RESOURCE_EXHAUSTED"), {
    status: 429,
    details: [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: "7s" }],
  });
  const retryInfoClassified = classifyGeminiError(retryInfo);
  assert.equal(retryInfoClassified.retryDelayMs, 7000);
});

test("getNextPacificMidnightMs handles PST, PDT, and DST spring-forward", () => {
  // Winter (PST, UTC-8): Jan 15 04:00 PST -> Jan 16 00:00 PST = 08:00Z.
  assert.equal(
    getNextPacificMidnightMs(Date.UTC(2026, 0, 15, 12, 0)),
    Date.UTC(2026, 0, 16, 8, 0)
  );
  // Spring-forward day (Mar 8 2026, PDT by morning): Mar 8 03:00 PDT -> Mar 9 00:00 PDT = 07:00Z.
  assert.equal(
    getNextPacificMidnightMs(Date.UTC(2026, 2, 8, 10, 0)),
    Date.UTC(2026, 2, 9, 7, 0)
  );
  // Fall-back eve (Oct 31 23:00 PDT): next midnight is Nov 1 00:00 PDT = 07:00Z.
  assert.equal(
    getNextPacificMidnightMs(Date.UTC(2026, 10, 1, 6, 0)),
    Date.UTC(2026, 10, 1, 7, 0)
  );
});

test("evaluateRumorBatch omits response_format for nemotron-3-ultra and walks fallback chain to openrouter/free", async () => {
  const originalFetch = globalThis.fetch;
  const requests: Array<{ url: string; body: Record<string, unknown> }> = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
    requests.push({ url, body });

    const model = String(body.model);
    if (model === "stealth/tinsel-alpha") {
      return new Response(JSON.stringify({ error: { message: "upstream unavailable" } }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (model === "nvidia/nemotron-3-ultra-550b-a55b:free") {
      // Simulate HTTP 200 with empty content (soft failure -> must fall back)
      return new Response(
        JSON.stringify({
          model,
          choices: [{ message: { content: "" } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (model === "nvidia/nemotron-3.5-super-vl:free") {
      // Simulate invalid JSON (soft failure -> must fall back to openrouter/free)
      return new Response(
        JSON.stringify({
          model,
          choices: [{ message: { content: "not valid json" } }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        model: "google/gemma-4-26b-a4b-it:free",
        choices: [
          {
            message: {
              content: JSON.stringify({ items: [sampleEvalItem("rumor-1")] }),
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
        OPENROUTER_RUMOR_MODELS: undefined,
        OPENROUTER_RUMOR_MODEL: undefined,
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
          true,
          [],
          "ai",
          {
            minRequestIntervalMs: 0,
            warmupRetryDelayMs: 0,
            sleep: async () => {},
          }
        );

        // 1st model tried twice (initial + 1 warmup retry), then 2nd, 3rd, 4th (openrouter/free)
        assert.deepEqual(
          requests.map((r) => r.body.model),
          [
            "stealth/tinsel-alpha",
            "stealth/tinsel-alpha",
            "nvidia/nemotron-3-ultra-550b-a55b:free",
            "nvidia/nemotron-3.5-super-vl:free",
            "openrouter/free",
          ]
        );

        for (const req of requests) {
          assert.equal(req.url, OPENROUTER_API_URL);
          assert.equal(req.body.stream, true);
          assert.deepEqual(req.body.provider, {
            max_price: { prompt: 0, completion: 0 },
          });
          assert.deepEqual(req.body.reasoning, { effort: "low" });
        }

        // stealth/tinsel-alpha & nemotron-3.5-super-vl send json_schema; nemotron-3-ultra omits response_format
        assert.equal(
          (requests[0].body.response_format as { type?: string } | undefined)?.type,
          "json_schema"
        );
        assert.equal(requests[2].body.response_format, undefined);
        assert.equal(
          (requests[3].body.response_format as { type?: string } | undefined)?.type,
          "json_schema"
        );

        assert.equal(result.llmEvaluatedCount, 1);
        assert.equal(result.geminiEvaluatedCount, 0);
        assert.equal(result.modelUsed, "google/gemma-4-26b-a4b-it:free");
        assert.equal(result.items[0].evaluatedBy, "openrouter");
        assert.equal(result.items[0].rumor?.model, "google/gemma-4-26b-a4b-it:free");
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("evaluateRumorBatch retries once on initial cold-start failure and succeeds on 1st priority model", async () => {
  const originalFetch = globalThis.fetch;
  let attempts = 0;
  const sleeps: number[] = [];

  globalThis.fetch = (async () => {
    attempts++;
    if (attempts === 1) {
      throw new TypeError("socket hang up");
    }
    return makeSseResponse([
      ": OPENROUTER PROCESSING",
      `data: ${JSON.stringify({ model: "stealth/tinsel-alpha", choices: [{ delta: { reasoning: "Evaluating candidate..." } }] })}`,
      `data: ${JSON.stringify({ model: "stealth/tinsel-alpha", choices: [{ delta: { content: '{"items":[' } }] })}`,
      `data: ${JSON.stringify({ model: "stealth/tinsel-alpha", choices: [{ delta: { content: `${JSON.stringify(sampleEvalItem("rumor-sse", "SSE headline"))}]}` } }] })}`,
      "data: [DONE]",
    ]);
  }) as typeof fetch;

  try {
    await withEnv(
      {
        OPENROUTER_API_KEY: "test-openrouter-key",
        OPENROUTER_RUMOR_MODELS: undefined,
        OPENROUTER_RUMOR_MODEL: undefined,
      },
      async () => {
        const result = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: {
                ...candidate("SSE test", "Testing streaming response"),
                externalId: "rumor-sse",
              },
            },
          ],
          true,
          [],
          "ai",
          {
            minRequestIntervalMs: 0,
            warmupRetryDelayMs: 2500,
            sleep: async (ms) => {
              sleeps.push(ms);
            },
          }
        );

        assert.equal(attempts, 2);
        assert.deepEqual(sleeps, [2500]);
        assert.equal(result.llmEvaluatedCount, 1);
        assert.equal(result.modelUsed, "stealth/tinsel-alpha");
        assert.equal(result.items[0].headline, "SSE headline");
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("evaluateRumorBatch aborts hung SSE stream (comments only) on TTFT timeout and falls back", async () => {
  const originalFetch = globalThis.fetch;
  const modelsTried: string[] = [];

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}")) as { model: string };
    modelsTried.push(body.model);

    if (body.model === "stealth/tinsel-alpha") {
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(": OPENROUTER PROCESSING\n\n"));
          init?.signal?.addEventListener("abort", () => {
            controller.error(init.signal?.reason ?? new Error("aborted"));
          });
        },
      });
      return new Response(stream, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });
    }

    return makeSseResponse([
      `data: ${JSON.stringify({ model: body.model, choices: [{ delta: { content: JSON.stringify({ items: [sampleEvalItem("rumor-ttft", "Recovered via fallback")] }) } }] })}`,
      "data: [DONE]",
    ]);
  }) as typeof fetch;

  try {
    await withEnv(
      {
        OPENROUTER_API_KEY: "test-openrouter-key",
        OPENROUTER_RUMOR_MODELS: "stealth/tinsel-alpha,nvidia/nemotron-3.5-super-vl:free",
        OPENROUTER_RUMOR_MODEL: undefined,
      },
      async () => {
        const result = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: {
                ...candidate("Hung cold start", "Testing TTFT abort"),
                externalId: "rumor-ttft",
              },
            },
          ],
          true,
          [],
          "ai",
          {
            ttftTimeoutMs: 40,
            idleTimeoutMs: 200,
            totalTimeoutMs: 1000,
            minRequestIntervalMs: 0,
            warmupRetryDelayMs: 0,
            sleep: async () => {},
          }
        );

        assert.deepEqual(modelsTried, [
          "stealth/tinsel-alpha",
          "stealth/tinsel-alpha",
          "nvidia/nemotron-3.5-super-vl:free",
        ]);
        assert.equal(result.llmEvaluatedCount, 1);
        assert.equal(result.modelUsed, "nvidia/nemotron-3.5-super-vl:free");
        assert.equal(result.items[0].headline, "Recovered via fallback");
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("evaluateRumorBatch enforces 20 RPM pacing, respects 429 Retry-After, and honors per-run request cap", async () => {
  const originalFetch = globalThis.fetch;
  const sleepCalls: number[] = [];
  let fakeNow = 1_000_000;
  let fetchCount = 0;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    fetchCount++;
    const body = JSON.parse(String(init?.body ?? "{}")) as { model: string };
    if (body.model === "stealth/tinsel-alpha") {
      return new Response(JSON.stringify({ error: { message: "rate limited" } }), {
        status: 429,
        headers: { "Content-Type": "application/json", "Retry-After": "5" },
      });
    }
    return new Response(
      JSON.stringify({
        model: body.model,
        choices: [
          {
            message: {
              content: JSON.stringify({ items: [sampleEvalItem("rumor-rpm")] }),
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
        OPENROUTER_RUMOR_MODELS: "stealth/tinsel-alpha,nvidia/nemotron-3.5-super-vl:free",
        OPENROUTER_RUMOR_MODEL: undefined,
      },
      async () => {
        const result = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: {
                ...candidate("Rate limit test", "Checking 429 Retry-After pacing"),
                externalId: "rumor-rpm",
              },
            },
          ],
          true,
          [],
          "ai",
          {
            minRequestIntervalMs: 3200,
            maxRequestsPerRun: 2,
            now: () => fakeNow,
            sleep: async (ms) => {
              sleepCalls.push(ms);
              fakeNow += ms;
            },
          }
        );

        assert.equal(fetchCount, 2);
        assert.deepEqual(sleepCalls, [5000]);
        assert.equal(result.llmEvaluatedCount, 1);
        assert.equal(result.modelUsed, "nvidia/nemotron-3.5-super-vl:free");

        // Now verify per-run budget cap of 1 stops fallback after the 429
        fetchCount = 0;
        const capped = await evaluateRumorBatch(
          [
            {
              source: rumorSource,
              candidate: {
                ...candidate("Budget cap test", "Should stop after 1 request"),
                externalId: "rumor-cap",
              },
            },
          ],
          true,
          [],
          "ai",
          {
            minRequestIntervalMs: 0,
            maxRequestsPerRun: 1,
            sleep: async () => {},
          }
        );
        assert.equal(fetchCount, 1);
        assert.equal(capped.llmEvaluatedCount, 0);
        assert.equal(capped.items[0].evaluatedBy, "rule");
      }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Gemini daily-quota 429 falls through to the next model and stays exhausted for later chunks", async () => {
  const calls: string[] = [];
  const quotaStore = createMemoryGeminiQuotaStore();
  const client = {
    interactions: {
      create: async (params: any) => {
        calls.push(params.model);
        if (params.model === "gemini-4-hydrogen") {
          throw Object.assign(
            new Error(
              "Quota exceeded for metric: generate_content_free_tier_requests, quotaId: GenerateRequestsPerDayPerProjectPerModel-FreeTier"
            ),
            { status: 429 }
          );
        }
        const input = JSON.parse(params.input) as { candidates: Array<{ id: string }> };
        const items = input.candidates.map((c) => sampleEvalItem(c.id));
        return { output_text: JSON.stringify({ items }) };
      },
    },
  };

  await withEnv({ GEMINI_API_KEY: "test-gemini-key" }, async () => {
    const entries = Array.from({ length: 11 }, (_, i) => geminiEntry(`rumor-dq-${i + 1}`));
    const result = await evaluateRumorBatch(entries, true, [], "ai", {
      geminiClient: client,
      geminiQuotaStore: quotaStore,
      sleep: async () => {},
    });

    // Chunk 1: hydrogen (daily quota) -> 3.8-flash. Chunk 2 must skip hydrogen.
    assert.deepEqual(calls, ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.8-flash"]);
    assert.equal(result.llmEvaluatedCount, 11);
    assert.equal(result.geminiEvaluatedCount, 11);
    assert.equal(result.modelUsed, "gemini-3.8-flash");
    assert.equal(result.items[0].evaluatedBy, "gemini");
    assert.equal(result.items[0].rumor?.model, "gemini-3.8-flash");

    const hydrogenState = await quotaStore.get("gemini-4-hydrogen", Date.now());
    assert.ok(hydrogenState);
    assert.ok(hydrogenState.exhaustedUntilMs > Date.now());
  });
});

test("Gemini burst 429 backs off and retries the same model", async () => {
  const calls: string[] = [];
  const sleeps: number[] = [];
  let fakeNow = 1_000_000;
  let hydrogenAttempts = 0;
  const client = {
    interactions: {
      create: async (params: any) => {
        calls.push(params.model);
        if (params.model === "gemini-4-hydrogen" && hydrogenAttempts++ === 0) {
          throw Object.assign(new Error("Please retry in 2.0s. RATE_LIMIT_EXCEEDED"), {
            status: 429,
          });
        }
        const input = JSON.parse(params.input) as { candidates: Array<{ id: string }> };
        const items = input.candidates.map((c) => sampleEvalItem(c.id));
        return { output_text: JSON.stringify({ items }) };
      },
    },
  };

  await withEnv({ GEMINI_API_KEY: "test-gemini-key" }, async () => {
    const result = await evaluateRumorBatch([geminiEntry("rumor-burst-1")], true, [], "ai", {
      geminiClient: client,
      geminiQuotaStore: createMemoryGeminiQuotaStore(),
      now: () => fakeNow,
      sleep: async (ms) => {
        sleeps.push(ms);
        fakeNow += ms;
      },
    });

    assert.deepEqual(calls, ["gemini-4-hydrogen", "gemini-4-hydrogen"]);
    // 5 RPM pacing dominates the 2s RetryInfo delay: retry starts >= 12.5s later.
    assert.deepEqual(sleeps, [12_500]);
    assert.equal(result.llmEvaluatedCount, 1);
    assert.equal(result.modelUsed, "gemini-4-hydrogen");
  });
});

test("Gemini skips a model that already reached its proactive daily budget", async () => {
  const calls: string[] = [];
  const quotaStore = createMemoryGeminiQuotaStore();
  const preseedNow = Date.now();
  for (let i = 0; i < 18; i++) {
    await quotaStore.recordAttempt("gemini-4-hydrogen", preseedNow);
  }

  await withEnv({ GEMINI_API_KEY: "test-gemini-key" }, async () => {
    const result = await evaluateRumorBatch([geminiEntry("rumor-budget-1")], true, [], "ai", {
      geminiClient: makeFakeGeminiClient(calls),
      geminiQuotaStore: quotaStore,
      sleep: async () => {},
    });

    assert.deepEqual(calls, ["gemini-3.8-flash"]);
    assert.equal(result.llmEvaluatedCount, 1);
    assert.equal(result.modelUsed, "gemini-3.8-flash");
  });
});

test("callLlmJsonBatch with an explicit Lite modelChain only calls the Lite model", async () => {
  const calls: string[] = [];
  const client = {
    interactions: {
      create: async (params: any) => {
        calls.push(params.model);
        return { output_text: JSON.stringify({ items: [{ id: "a", titleKo: "제목" }] }) };
      },
    },
  };

  await withEnv({ GEMINI_API_KEY: "test-gemini-key" }, async () => {
    const result = await callLlmJsonBatch<{ id: string }>({
      systemInstruction: "Translate.",
      schema: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: { id: { type: "string" } },
              required: ["id"],
            },
            required: ["items"],
          },
        },
        required: ["items"],
      },
      inputJsons: [JSON.stringify({ items: [{ id: "a" }] })],
      modelChain: ["gemini-3.5-flash-lite"],
      runtimeOptions: {
        geminiClient: client,
        geminiQuotaStore: createMemoryGeminiQuotaStore(),
        sleep: async () => {},
      },
    });

    assert.deepEqual(calls, ["gemini-3.5-flash-lite"]);
    assert.equal(result.items.length, 1);
    assert.equal(result.modelUsed, "gemini-3.5-flash-lite");
  });
});
