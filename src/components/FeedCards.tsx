import { memo } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { RelativeTime } from "./FeedTime";
import { isGenericDevImpact } from "@/lib/devimpact";
import { isPrereleaseItem } from "@/lib/prerelease";
import { Badge, cn } from "./ui";
import type {
  Category,
  CredibilityLevel,
  EvidenceBasis,
  Importance,
  RumorType,
  UpdateItem,
} from "@/lib/types";

const CATEGORY_LABELS: Record<Category, string> = {
  new_model: "New Model",
  new_feature: "New Feature",
  pricing: "Pricing & Limits",
  deprecation: "Deprecation",
  coding_tool: "Coding Tool / SDK",
  bugfix: "Bug Fix",
  research: "Research",
  gpu_accelerator: "GPU & Accelerators",
  cpu_silicon: "CPU & Silicon",
  memory_foundry: "Memory & Foundry",
  local_ai_hw: "Local AI Compute",
  driver_runtime: "Drivers & Runtimes",
  benchmark: "Benchmarks",
};

const IMPORTANCE: Record<
  Importance,
  { label: string; tone: "negative" | "info" | "neutral" }
> = {
  major: { label: "MAJOR", tone: "negative" },
  minor: { label: "MINOR", tone: "info" },
  patch: { label: "PATCH", tone: "neutral" },
};

const CREDIBILITY: Record<
  CredibilityLevel,
  { label: string; tone: "positive" | "caution" | "negative" | "neutral"; icon: typeof ShieldCheck }
> = {
  high: { label: "HIGH", tone: "positive", icon: ShieldCheck },
  medium: { label: "MEDIUM", tone: "caution", icon: AlertTriangle },
  low: { label: "LOW", tone: "negative", icon: ShieldAlert },
  unverified: { label: "UNVERIFIED", tone: "neutral", icon: AlertCircle },
};

const RUMOR_TYPE_LABELS: Record<RumorType, string> = {
  unreleased_leak: "Unreleased Leak",
  insider_report: "Insider Report",
  community_buzz: "Community Buzz",
  early_research: "Early Research",
};

const EVIDENCE_BASIS_LABELS: Record<EvidenceBasis, string> = {
  code_or_ui_artifact: "Code / UI Artifact",
  multiple_reports: "Multiple Reports",
  named_insider: "Named Insider",
  single_source: "Single Source",
  speculation: "Speculation",
};

const CARD_CLASS =
  "rounded-lg border border-line bg-surface p-4 shadow-card transition-shadow duration-150 hover:shadow-raised sm:p-5";
const BULLET_CLASS =
  "mt-3 space-y-1.5 text-[13px] leading-relaxed text-ink-muted sm:text-sm";
const FOOTER_CLASS =
  "mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3";
const SOURCE_LINK =
  "inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-xs font-semibold text-tone-info-fg transition-colors duration-150 hover:bg-tone-info-bg sm:min-h-8";
const CORROBORATION_LINK =
  "inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-xs font-semibold text-tone-indigo-fg transition-colors duration-150 hover:bg-tone-indigo-bg sm:min-h-8";

function Headline({ item }: { item: UpdateItem }) {
  return (
    <>
      <h2 className="mt-2.5 text-base font-semibold leading-snug text-ink sm:text-[17px]">
        {item.headline}
      </h2>
      {item.headline !== item.title ? (
        <p className="mt-1 text-xs text-ink-subtle">{item.title}</p>
      ) : null}
    </>
  );
}

function Bullets({ lines, tone }: { lines: string[]; tone: "accent" | "signal" }) {
  if (lines.length === 0) return null;
  const seen = new Map<string, number>();
  const keyFor = (line: string) => {
    const count = seen.get(line) ?? 0;
    seen.set(line, count + 1);
    return count === 0 ? line : `${line}#${count}`;
  };
  return (
    <ul className={BULLET_CLASS}>
      {lines.map((line) => (
        <li key={keyFor(line)} className="flex items-start gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "mt-2 h-1 w-1 shrink-0 rounded-sm",
              tone === "accent" ? "bg-accent" : "bg-signal"
            )}
          />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

export const RumorCard = memo(function RumorCard({
  item,
  evaluatorModel,
}: {
  item: UpdateItem;
  evaluatorModel: string;
}) {
  const rumor = item.rumor;
  if (!rumor) return null;
  const cred = CREDIBILITY[rumor.credibility];
  const CredIcon = cred.icon;
  const corroborations = item.corroboratingSources ?? [];

  return (
    <article className={cn(CARD_CLASS, "rail-signal")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={cred.tone}>
            <CredIcon aria-hidden="true" className="h-3 w-3" />
            <span translate="no">
              {cred.label} · {rumor.credibilityScore}/100
            </span>
          </Badge>
          <Badge tone="neutral">
            <span translate="no">{item.vendor}</span>
          </Badge>
          {item.vendor !== item.sourceName ? (
            <span translate="no" className="text-xs text-ink-subtle">
              {item.sourceName}
            </span>
          ) : null}
          <span aria-hidden="true" className="text-ink-subtle">
            ·
          </span>
          <span className="text-[11px] font-medium text-tone-caution-fg">
            {RUMOR_TYPE_LABELS[rumor.rumorType]}
          </span>
          <span aria-hidden="true" className="text-ink-subtle">
            ·
          </span>
          <span className="text-[11px] text-ink-subtle">
            {EVIDENCE_BASIS_LABELS[rumor.evidenceBasis]}
          </span>
          {corroborations.length > 1 ? (
            <Badge tone="indigo">
              Corroborated · <span translate="no">{corroborations.length}</span> Sources
            </Badge>
          ) : null}
        </div>
        <RelativeTime iso={item.publishedAt} className="text-[11px] text-ink-subtle" />
      </div>

      <Headline item={item} />
      <Bullets lines={item.summary} tone="signal" />

      <div className="inset-panel mt-3.5 space-y-1.5 rounded-md p-3 text-xs text-ink-muted">
        <p>
          <strong className="font-semibold text-ink">Core Claim: </strong>
          {rumor.claim}
        </p>
        {rumor.impact ? (
          <p>
            <strong className="font-semibold text-ink">Why It Matters: </strong>
            {rumor.impact}
          </p>
        ) : null}
        <p>
          <strong className="font-semibold text-ink">Evidence / Basis: </strong>
          {rumor.evidenceSummary}
        </p>
        <p className="text-ink-subtle">
          <strong className="font-semibold text-ink-muted">Caveat / Unconfirmed: </strong>
          {rumor.caveat}
        </p>
      </div>

      <div className={FOOTER_CLASS}>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral">{CATEGORY_LABELS[item.category]}</Badge>
          <Badge
            tone={rumor.evaluatedBy !== "rule" ? "positive" : "neutral"}
            wrap
            className="min-w-0"
          >
            <Sparkles aria-hidden="true" className="h-3 w-3 shrink-0" />
            <span translate="no" className="min-w-0 break-all">
              {rumor.evaluatedBy === "openrouter"
                ? `Evaluated by OpenRouter (${rumor.model ?? evaluatorModel})`
                : rumor.evaluatedBy === "gemini"
                  ? `Evaluated by Gemini (${rumor.model ?? evaluatorModel})`
                  : "Heuristic Eval"}
            </span>
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {corroborations.length > 1 ? (
            corroborations.map((src) => (
              <a
                key={`${src.sourceId}:${src.url}`}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                translate="no"
                title={src.title}
                className={CORROBORATION_LINK}
              >
                <span>{src.sourceName}</span>
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            ))
          ) : (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(SOURCE_LINK, "text-tone-caution-fg hover:bg-tone-caution-bg")}
            >
              <span>Read Source</span>
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
});

export const OfficialCard = memo(function OfficialCard({
  item,
}: {
  item: UpdateItem;
}) {
  const imp = IMPORTANCE[item.importance];
  return (
    <article className={cn(CARD_CLASS, "rail-accent")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={imp.tone}>
            <span translate="no">{imp.label}</span>
          </Badge>
          {isPrereleaseItem(item) ? (
            <Badge tone="violet">PRE-RELEASE</Badge>
          ) : null}
          <Badge tone="neutral">
            <span translate="no">{item.vendor}</span>
          </Badge>
          {item.vendor !== item.sourceName ? (
            <span translate="no" className="text-xs text-ink-subtle">
              {item.sourceName}
            </span>
          ) : null}
        </div>
        <RelativeTime iso={item.publishedAt} className="text-[11px] text-ink-subtle" />
      </div>

      <Headline item={item} />
      <Bullets lines={item.summary} tone="accent" />

      {item.devImpact && !isGenericDevImpact(item.devImpact) ? (
        <div className="inset-panel mt-3 rounded-md px-3 py-2 text-xs text-ink-muted">
          <strong className="font-semibold text-ink">Developer Note: </strong>
          {item.devImpact}
        </div>
      ) : null}

      <div className={FOOTER_CLASS}>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral">{CATEGORY_LABELS[item.category]}</Badge>
          {item.audiences.includes("developer") ? (
            <Badge tone="sky">Developers</Badge>
          ) : null}
          {item.audiences.includes("general") ? (
            <Badge tone="violet">General</Badge>
          ) : null}
        </div>

        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={SOURCE_LINK}
        >
          <span>Read Source</span>
          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
});
