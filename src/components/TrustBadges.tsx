import React from "react";
import { ShieldCheck, ShieldAlert, AlertTriangle, Gauge } from "lucide-react";
import type { SafetyReport, TokenEstimate } from "@/lib/registry";

interface TrustBadgesProps {
  safety: SafetyReport;
  tokenEstimate: TokenEstimate;
  locale?: string;
}

export default function TrustBadges({
  safety,
  tokenEstimate,
  locale = "en",
}: TrustBadgesProps) {
  const isUz = locale === "uz";

  const safetyConfig =
    safety.status === "clean"
      ? {
          icon: ShieldCheck,
          className:
            "bg-emerald-500/10 border-emerald-500/25 text-emerald-400",
          label: isUz
            ? `Xavfsiz · ${safety.score}/100`
            : `Safe · ${safety.score}/100`,
        }
      : safety.status === "review"
      ? {
          icon: AlertTriangle,
          className: "bg-amber-500/10 border-amber-500/25 text-amber-400",
          label: isUz
            ? `Tekshirish · ${safety.score}/100`
            : `Review · ${safety.score}/100`,
        }
      : {
          icon: ShieldAlert,
          className: "bg-red-500/10 border-red-500/25 text-red-400",
          label: isUz
            ? `Xavfli · ${safety.score}/100`
            : `Flagged · ${safety.score}/100`,
        };

  const SafetyIcon = safetyConfig.icon;
  const safetyTitle =
    safety.findings.length > 0
      ? safety.findings.map((f) => `[${f.severity}] ${f.title}`).join("\n")
      : isUz
      ? "Avtomatik xavfsizlik skaneri: muammo topilmadi"
      : "Automated security scan: no issues detected";

  const tierLabel =
    tokenEstimate.tier === "compact"
      ? isUz
        ? "Ixcham"
        : "Compact"
      : tokenEstimate.tier === "medium"
      ? isUz
        ? "O'rta"
        : "Medium"
      : isUz
      ? "Katta"
      : "Heavy";

  return (
    <>
      <span
        title={safetyTitle}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${safetyConfig.className}`}
      >
        <SafetyIcon className="h-3.5 w-3.5 shrink-0" />
        <span>{safetyConfig.label}</span>
      </span>

      <span
        title={
          isUz
            ? `Taxminiy kontekst hajmi: ~${tokenEstimate.tokens} token (${tokenEstimate.lines} qator)`
            : `Estimated context footprint: ~${tokenEstimate.tokens} tokens (${tokenEstimate.lines} lines)`
        }
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink/5 px-2.5 py-1 text-xs font-medium text-zinc-400"
      >
        <Gauge className="h-3.5 w-3.5 shrink-0 text-brand" />
        <span>
          ~{tokenEstimate.tokens} tok · {tierLabel}
        </span>
      </span>
    </>
  );
}
