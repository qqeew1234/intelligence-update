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

const IMPORTANCE_STYLES: Record<Importance, { label: string; className: string }> = {
  major: {
    label: "MAJOR",
    className:
      "bg-rose-500/10 text-rose-700 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
  },
  minor: {
    label: "MINOR",
    className:
      "bg-blue-500/10 text-blue-700 ring-1 ring-blue-500/20 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25",
  },
  patch: {
    label: "PATCH",
    className:
      "bg-black/[0.05] text-neutral-700 ring-1 ring-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-300 dark:ring-white/[0.12]",
  },
};

const CREDIBILITY_STYLES: Record<
  CredibilityLevel,
  { label: string; className: string; icon: typeof ShieldCheck }
> = {
  high: {
    label: "HIGH",
    className:
      "bg-emerald-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25",
    icon: ShieldCheck,
  },
  medium: {
    label: "MEDIUM",
    className:
      "bg-amber-500/10 text-amber-800 ring-1 ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25",
    icon: AlertTriangle,
  },
  low: {
    label: "LOW",
    className:
      "bg-rose-500/10 text-rose-700 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25",
    icon: ShieldAlert,
  },
  unverified: {
    label: "UNVERIFIED",
    className:
      "bg-black/[0.05] text-neutral-700 ring-1 ring-black/[0.08] dark:bg-white/[0.08] dark:text-neutral-300 dark:ring-white/[0.12]",
    icon: AlertCircle,
  },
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


export const RumorCard = memo(function RumorCard({
  item,
  evaluatorModel,
}: {
  item: UpdateItem;
  evaluatorModel: string;
}) {
  const rumor = item.rumor;
  if (!rumor) return null;
  const credStyle = CREDIBILITY_STYLES[rumor.credibility];
  const CredIcon = credStyle.icon;
  return (
      <article
                          className="feed-card-rumor rounded-2xl p-4 transition duration-200 hover:shadow-[0_10px_28px_-14px_rgba(217,119,6,0.35)] sm:p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                translate="no"
                                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${credStyle.className}`}
                              >
                                <CredIcon className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  {credStyle.label} · {rumor.credibilityScore}/100
                                </span>
                              </span>
                              <span
                                translate="no"
                                className="whitespace-nowrap rounded-md bg-neutral-900 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-white/[0.14] dark:text-neutral-100"
                              >
                                {item.vendor}
                              </span>
                              <span
                                translate="no"
                                className="text-xs font-medium text-neutral-600 dark:text-neutral-400"
                              >
                                {item.vendor !== item.sourceName ? item.sourceName : null}
                              </span>
                              <span aria-hidden="true" className="text-neutral-400 dark:text-neutral-500">
                                ·
                              </span>
                              <span className="whitespace-nowrap text-[11px] font-medium text-amber-800 dark:text-amber-300">
                                {RUMOR_TYPE_LABELS[rumor.rumorType]}
                              </span>
                              <span aria-hidden="true" className="text-neutral-400 dark:text-neutral-500">
                                ·
                              </span>
                              <span className="whitespace-nowrap text-[11px] text-neutral-600 dark:text-neutral-400">
                                {EVIDENCE_BASIS_LABELS[rumor.evidenceBasis]}
                              </span>
                              {(item.corroboratingSources?.length ?? 1) > 1 && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25">
                                  Corroborated ·{" "}
                                  <span translate="no">{item.corroboratingSources!.length}</span>{" "}
                                  Sources
                                </span>
                              )}
                            </div>

                            <RelativeTime iso={item.publishedAt} className="text-xs text-neutral-600 dark:text-neutral-400" />
                          </div>

                          <h2 className="mt-2.5 text-base font-bold leading-snug text-neutral-900 dark:text-neutral-50 sm:text-[17px]">
                            {item.headline}
                          </h2>

                          {item.headline !== item.title && (
                            <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                              {item.title}
                            </p>
                          )}

                          {item.summary.length > 0 && (
                            <ul className="mt-3 space-y-1.5 text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300 sm:text-sm">
                              {item.summary.map((line, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* Credibility & Evidence Assessment Panel */}
                          <div className="inset-panel mt-3.5 space-y-1.5 rounded-2xl p-3 text-xs text-neutral-700 dark:text-neutral-300">
                            <p>
                              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                Core Claim:{" "}
                              </span>
                              {rumor.claim}
                            </p>
                            {rumor.impact && (
                              <p>
                                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                  Why It Matters:{" "}
                                </span>
                                {rumor.impact}
                              </p>
                            )}
                            <p>
                              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                                Evidence / Basis:{" "}
                              </span>
                              {rumor.evidenceSummary}
                            </p>
                            <p className="text-neutral-600 dark:text-neutral-400">
                              <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                                Caveat / Unconfirmed:{" "}
                              </span>
                              {rumor.caveat}
                            </p>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-white/[0.08] dark:text-neutral-300">
                                {CATEGORY_LABELS[item.category]}
                              </span>
                              <span
                                translate="no"
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  rumor.evaluatedBy !== "rule"
                                    ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                    : "bg-black/[0.05] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300"
                                }`}
                              >
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                {rumor.evaluatedBy === "openrouter"
                                  ? `Evaluated by OpenRouter (${rumor.model ?? evaluatorModel})`
                                  : rumor.evaluatedBy === "gemini"
                                    ? `Evaluated by Gemini (${rumor.model ?? evaluatorModel})`
                                    : "Heuristic Eval"}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {(item.corroboratingSources?.length ?? 1) > 1 ? (
                                item.corroboratingSources!.map((src, idx) => (
                                  <a
                                    key={`${src.sourceId}-${idx}`}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    translate="no"
                                    title={src.title}
                                    className="inline-flex min-h-[40px] sm:min-h-[32px] items-center gap-1 rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:bg-indigo-400/15 dark:text-indigo-300 dark:hover:bg-indigo-400/25"
                                  >
                                    <span>{src.sourceName}</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                ))
                              ) : (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-white/[0.08]"
                                >
                                  <span>Read Source</span>
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>
                        </article>
  );
});


export const OfficialCard = memo(function OfficialCard({ item }: { item: UpdateItem }) {
  const imp = IMPORTANCE_STYLES[item.importance];
  return (
      <article
                        className="feed-card-official rounded-2xl p-4 transition duration-200 hover:shadow-[0_10px_28px_-14px_rgba(37,99,235,0.35)] sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              translate="no"
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide ${imp.className}`}
                            >
                              {imp.label}
                            </span>
                            {isPrereleaseItem(item) && (
                              <span className="inline-flex items-center rounded-md bg-violet-500/10 px-2 py-0.5 text-[11px] font-bold tracking-wide text-violet-700 ring-1 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25">
                                PRE-RELEASE
                              </span>
                            )}
                            <span
                              translate="no"
                              className="rounded-md bg-neutral-900 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-white/[0.14] dark:text-neutral-100"
                            >
                              {item.vendor}
                            </span>
                            <span
                              translate="no"
                              className="text-xs font-medium text-neutral-600 dark:text-neutral-400"
                            >
                              {item.vendor !== item.sourceName ? item.sourceName : null}
                            </span>
                          </div>

                          <RelativeTime iso={item.publishedAt} className="text-xs text-neutral-600 dark:text-neutral-400" />
                        </div>

                        <h2 className="mt-2.5 text-base font-bold leading-snug text-neutral-900 dark:text-neutral-50 sm:text-[17px]">
                          {item.headline}
                        </h2>

                        {item.headline !== item.title && (
                          <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                            {item.title}
                          </p>
                        )}

                        {item.summary.length > 0 && (
                          <ul className="mt-3 space-y-1.5 text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300 sm:text-sm">
                            {item.summary.map((line, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400" />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {item.devImpact && !isGenericDevImpact(item.devImpact) && (
                          <div className="inset-panel mt-3 rounded-2xl px-3 py-2 text-xs text-neutral-600 dark:text-neutral-300">
                            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                              Developer Note:{" "}
                            </span>
                            {item.devImpact}
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-neutral-700 dark:bg-white/[0.08] dark:text-neutral-300">
                              {CATEGORY_LABELS[item.category]}
                            </span>
                            {item.audiences.includes("developer") && (
                              <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                                Developers
                              </span>
                            )}
                            {item.audiences.includes("general") && (
                              <span className="rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                                General
                              </span>
                            )}
                          </div>

                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-400/15"
                          >
                            <span>Read Source</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </article>
  );
});
