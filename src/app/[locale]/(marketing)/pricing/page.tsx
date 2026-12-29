"use client";

import React from "react";
import { useLocale } from "next-intl";
import {
  CheckCircle2,
  GitBranch,
  Heart,
  ShieldCheck,
  Terminal,
  Sparkles,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { Link } from "@/i18n/routing";

export default function OpenSourcePage() {
  const locale = useLocale();
  const isUz = locale === "uz";

  const pillars = [
    {
      icon: Terminal,
      title: isUz ? "Universal CLI & Adapterlar" : "Universal CLI & Adapters",
      desc: isUz
        ? "Bitta paketni AGENTS.md, CLAUDE.md, .cursor/rules/*.mdc, Windsurf yoki SKILL.md formatiga bir buyruq bilan o'rnating."
        : "Install any package as AGENTS.md, CLAUDE.md, .cursor/rules/*.mdc, Windsurf, or SKILL.md in a single command.",
    },
    {
      icon: ShieldCheck,
      title: isUz ? "Avtomatik Security Scanner" : "Automated Security Scanner",
      desc: isUz
        ? "Prompt injection, maxfiy kalitlar sizib chiqishi, xavfli shell buyruqlari va path traversal bo'yicha real vaqt tekshiruvi."
        : "Deterministic checks for prompt injection, secret leakage, dangerous shell commands, and path traversal.",
    },
    {
      icon: Sparkles,
      title: isUz ? "Standart MCP Server & llms.txt" : "Standard MCP Server & llms.txt",
      desc: isUz
        ? "AI agentlar JSON-RPC 2.0 MCP protokoli va /llms.txt orqali DevCommons'dan to'g'ridan-to'g'ri bilim tortib oladi."
        : "Let AI agents discover, audit, and pull skills directly over standard JSON-RPC 2.0 MCP and /llms.txt.",
    },
  ];

  const included = isUz
    ? [
        "100% bepul va MIT litsenziyali ochiq manba",
        "Cheksiz ommaviy skill, rule, spec va workflow'lar",
        "Universal CLI (`devcommons add --target ...`)",
        "Standart MCP server (`devcommons_search`, `devcommons_pull`, `devcommons_audit`)",
        "Har bir paket uchun Security Score va Token footprint",
        "Hech qanday vendor lock-in yo'q — oddiy Markdown va JSON",
      ]
    : [
        "100% free and MIT-licensed open source",
        "Unlimited public skills, rules, specs & workflows",
        "Universal CLI (`devcommons add --target ...`)",
        "Standard MCP server (`devcommons_search`, `devcommons_pull`, `devcommons_audit`)",
        "Automated Security Score & Token footprint on every package",
        "Zero vendor lock-in — plain portable Markdown & JSON",
      ];

  return (
    <div className="min-h-screen bg-surface">
      <div className="relative container mx-auto max-w-[1100px] px-4 py-20 pb-28 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 mb-6">
            <Heart className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-400 tracking-wide uppercase">
              {isUz ? "100% Bepul · Ochiq Manba" : "100% Free · Open Source"}
            </span>
          </div>
          <h1 className="text-4xl font-black tracking-tight text-fg sm:text-5xl mb-5 leading-[1.1]">
            {isUz
              ? "To'lovsiz. Hamma uchun ochiq ekotizim."
              : "Free Forever. Built in the Open."}
          </h1>
          <p className="text-base text-zinc-400 leading-relaxed max-w-xl mx-auto">
            {isUz
              ? "DevCommons — AI agent skill, rule va arxitektura spetsifikatsiyalari uchun ochiq registr. Hozirgi barcha vositalar — CLI, MCP, Security Scanner — mutlaqo bepul."
              : "DevCommons is an open registry for AI agent skills, rules, and engineering specs. Every tool — CLI, MCP, and Security Scanner — is free for everyone under the MIT license."}
          </p>
        </div>

        {/* Pillars */}
        <div className="grid md:grid-cols-3 gap-5 mb-12">
          {pillars.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl bg-surface-subtle border border-line p-6 flex flex-col gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 border border-brand/20">
                <Icon className="h-5 w-5 text-brand" />
              </div>
              <h2 className="text-base font-bold text-fg">{title}</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* Open Source Card */}
        <div className="rounded-2xl bg-surface-subtle border border-line p-8 md:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-line pb-8 mb-8">
            <div>
              <span className="inline-block px-2.5 py-1 rounded-lg bg-brand/10 text-brand text-[11px] font-bold uppercase tracking-widest border border-brand/20 mb-3">
                MIT License
              </span>
              <div className="flex items-end gap-2">
                <span className="text-5xl font-black text-fg leading-none">$0</span>
                <span className="text-zinc-500 text-sm font-medium mb-1">
                  {isUz ? "/ doimiy" : "/ forever"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/cli" className="btn-primary group">
                <span>{isUz ? "CLI & MCP ni sinash" : "Try CLI & MCP"}</span>
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <a
                href="https://github.com/OgabekHub/devcommons"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
              >
                <GitBranch className="h-4 w-4" />
                <span>{isUz ? "GitHub'da hissa qo'shish" : "Contribute on GitHub"}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <ul className="grid sm:grid-cols-2 gap-3.5 text-sm text-zinc-300">
            {included.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
