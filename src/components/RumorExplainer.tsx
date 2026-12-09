import { AlertTriangle } from "lucide-react";
import type { EvaluatorInfo } from "@/hooks/useFeedPolling";
import type { Domain } from "@/lib/types";

export function RumorExplainer({
  domain,
  rumorSourceCount,
  evaluator,
}: {
  domain: Domain;
  rumorSourceCount: number;
  evaluator: EvaluatorInfo;
}) {
  return (
    <div className="mb-3 flex items-start gap-2.5 rounded-md border border-tone-caution-ring bg-tone-caution-bg px-3.5 py-2.5 text-xs text-tone-caution-fg">
      <AlertTriangle
        aria-hidden="true"
        className="mt-0.5 h-4 w-4 shrink-0 text-tone-caution-fg"
      />
      <div className="space-y-1">
        <p>
          <strong className="font-semibold text-ink">How Signals Works:</strong>{" "}
          {domain === "hardware"
            ? "Collects silicon/GPU leaks, foundry & HBM supply-chain reports, architecture deep dives, and community threads across "
            : "Collects unconfirmed leaks, press scoops, early papers, and community threads across "}
          <span translate="no">{rumorSourceCount}</span> sources every hour.
        </p>
        <p>
          Incoming items pass 2-stage deduplication (canonical URL matching + 72h
          semantic clustering that merges corroborating sources), spam filtering, and
          structured briefing synthesis (claim, impact, evidence, caveat) with 0–100
          credibility scoring{" "}
          {evaluator.mode === "openrouter" ? (
            <>
              by <span translate="no">OpenRouter ({evaluator.model})</span>
            </>
          ) : evaluator.mode === "gemini" ? (
            <>
              by <span translate="no">Gemini ({evaluator.model})</span>
            </>
          ) : (
            "via rule-based fallback"
          )}
          .
        </p>
      </div>
    </div>
  );
}
