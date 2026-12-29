"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Link } from "@/i18n/routing";
import { useLocale } from "next-intl";
import dynamic from "next/dynamic";
import type { LucideIcon } from "lucide-react";
import {
  Code2,
  MessageSquare,
  Layers,
  Sparkles,
  Terminal,
  Users,
  Trophy,
  Rss,
  Bookmark,
  BarChart2,
  BookOpen,
  X,
  ChevronRight,
  ExternalLink,
  Gem,
} from "lucide-react";

const LanguageSwitcher = dynamic(() => import("@/components/LanguageSwitcher"), { ssr: true });
const ThemeToggle = dynamic(() => import("@/components/ThemeToggle"), { ssr: false });

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname() || "";
  const locale = useLocale();
  const cleanPath = pathname.replace(/^\/(uz|en)(?=\/|$)/, "") || "/";

  useEffect(() => {
    if (!mobileOpen || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onClose]);

  const navigationGroups: NavGroup[] = [
    {
      title: locale === "uz" ? "KUTUBXONA" : "LIBRARY",
      items: [
        { name: locale === "uz" ? "Snippetlar" : "Snippets", href: "/snippets", icon: Code2 },
        { name: locale === "uz" ? "AI Promptlar" : "AI Prompts", href: "/prompts", icon: MessageSquare },
        { name: locale === "uz" ? "Workflowlar" : "Workflows", href: "/workflows", icon: Layers },
      ],
    },
    {
      title: locale === "uz" ? "VOSITALAR" : "TOOLS",
      items: [
        { name: "Playground", href: "/playground", icon: Sparkles, badge: "LAB" },
        { name: "CLI & MCP Server", href: "/cli", icon: Terminal, badge: "IDE" },
      ],
    },
    {
      title: locale === "uz" ? "HAMJAMIYAT" : "COMMUNITY",
      items: [
        { name: locale === "uz" ? "Jamoalar" : "Team Workspaces", href: "/teams", icon: Users, badge: "NEW" },
        { name: locale === "uz" ? "Reyting" : "Leaderboard", href: "/leaderboard", icon: Trophy },
        { name: locale === "uz" ? "Lenta" : "Activity Feed", href: "/feed", icon: Rss },
      ],
    },
    {
      title: locale === "uz" ? "SHAXSIY" : "PERSONAL",
      items: [
        { name: locale === "uz" ? "Saqlanganlar" : "Saved Items", href: "/saved", icon: Bookmark },
        { name: locale === "uz" ? "Statistika" : "Analytics", href: "/analytics", icon: BarChart2 },
      ],
    },
    {
      title: locale === "uz" ? "RESURSLAR" : "RESOURCES",
      items: [
        { name: locale === "uz" ? "Qo'llanma" : "Documentation", href: "/docs", icon: BookOpen },
      ],
    },
  ];

  const isRouteActive = (href: string) =>
    cleanPath === href || cleanPath.startsWith(`${href}/`);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-3 text-zinc-400 select-none">
      <div className="space-y-5">
        {/* Mobile header */}
        <div className="flex items-center justify-between lg:hidden mb-1 px-2">
          <span className="text-xs font-bold tracking-wider text-zinc-500 uppercase">
            {locale === "uz" ? "Menyu" : "Menu"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-ink/6 hover:text-fg transition-colors"
            aria-label={locale === "uz" ? "Menyuni yopish" : "Close menu"}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label={locale === "uz" ? "Asosiy navigatsiya" : "Main navigation"} className="space-y-5">
          {navigationGroups.map((group) => (
            <div key={group.title} className="space-y-0.5">
              <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-widest text-zinc-600 uppercase">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = isRouteActive(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href as any}
                      onClick={onClose}
                      aria-current={isActive ? "page" : undefined}
                      className={`group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 border ${
                        isActive
                          ? "bg-ink/6 text-fg border-line"
                          : "border-transparent text-zinc-500 hover:bg-ink/4 hover:text-zinc-200"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? "text-brand" : "text-zinc-600 group-hover:text-zinc-400"
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-ink/6 text-zinc-500 border border-line">
                            {item.badge}
                          </span>
                        )}
                        {isActive && (
                          <div className="h-1.5 w-1.5 rounded-full bg-brand" />
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom cards */}
      <div className="mt-6 space-y-2 pt-4 border-t border-line px-1">
        {/* Mobile-only theme & language controls (hidden in Topbar on < sm) */}
        <div className="flex sm:hidden items-center justify-between gap-2 pb-2 mb-1 border-b border-line">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <Link
          href={"/pricing" as any}
          onClick={onClose}
          className="flex items-center justify-between rounded-lg p-3 bg-ink/3 border border-line hover:bg-ink/5 hover:border-line-strong transition-all group"
        >
          <div className="flex items-center gap-2.5">
            <Gem className="h-4 w-4 text-brand" />
            <div>
              <p className="text-xs font-semibold text-zinc-300 group-hover:text-fg transition-colors">
                {locale === "uz" ? "100% Bepul & Open Source" : "100% Free & Open Source"}
              </p>
              <p className="text-[10px] text-zinc-600">
                {locale === "uz" ? "MIT · Hissa qo'shing" : "MIT · Contribute via PR"}
              </p>
            </div>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-600 group-hover:text-zinc-400 group-hover:translate-x-0.5 transition-all" />
        </Link>

        <a
          href="https://github.com/OgabekHub/devcommons"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between text-[11px] text-zinc-600 hover:text-zinc-400 transition-colors px-1"
        >
          <span>GitHub Open Source</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 xl:w-64 shrink-0 border-r border-line bg-surface-subtle overflow-y-auto custom-scrollbar">
        {sidebarContent}
      </aside>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer */}
      <aside
        aria-hidden={!mobileOpen}
        className={`fixed top-0 left-0 bottom-0 z-50 w-64 bg-surface-subtle border-r border-line shadow-overlay transition-transform duration-300 ease-in-out lg:hidden overflow-y-auto custom-scrollbar ${
          mobileOpen ? "translate-x-0 visible" : "-translate-x-full invisible pointer-events-none"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
