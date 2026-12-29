import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase-server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { detectAgentConfig } from "@/lib/agent-config";
import { ArrowLeft, Calendar, User, Tag } from "lucide-react";
import { Link } from "@/i18n/routing";
import dynamic from "next/dynamic";
import CopyButton from "@/components/CopyButton";
import SnippetActions from "@/components/SnippetActions";
import BookmarkButton from "@/components/BookmarkButton";
import SponsorButton from "@/components/SponsorButton";
import DownloadButton from "@/components/DownloadButton";
import EmbedButton from "@/components/EmbedButton";
import ShareButton from "@/components/ShareButton";
import LanguageLogo from "@/components/LanguageLogo";
import AgentConfigBadge from "@/components/AgentConfigBadge";
import UsageStatsBadge from "@/components/UsageStatsBadge";
import ForkButton from "@/components/ForkButton";
import VerifiedBadge from "@/components/VerifiedBadge";
import TrustBadges from "@/components/TrustBadges";
import { scanRegistryPackage, estimateTokens } from "@/lib/registry";

// Prism'ga o'tgandan keyin CodeHighlighter SSR'ga mos — ssr:false KERAK EMAS
// (kod server HTML'da darhol ko'rinadi); dynamic() esa Prism'ni alohida
// chunk'ka ajratib, boshlang'ich bundle'ni yengil saqlaydi.
const CodeHighlighter = dynamic(() => import("@/components/CodeHighlighter"), {
  loading: () => <div className="h-64 animate-pulse bg-surface-overlay" />,
});

const LivePreview = dynamic(() => import("@/components/LivePreview"), {
  loading: () => <div className="h-32 bg-zinc-900/50 animate-pulse rounded-xl mt-4" />,
  ssr: false,
});

const PromptPlayground = dynamic(() => import("@/components/PromptPlayground"), {
  loading: () => <div className="h-64 bg-zinc-900/50 animate-pulse rounded-xl" />,
  ssr: false,
});

const VersionHistoryModal = dynamic(() => import("@/components/VersionHistoryModal"), {
  ssr: false,
});

const CommentsSection = dynamic(() => import("@/components/CommentsSection"), {
  loading: () => <div className="h-48 bg-zinc-900/50 animate-pulse rounded-xl mt-8" />,
  ssr: false,
});

interface Props {
  params: { id: string; locale: string };
}

export async function generateMetadata({ params: { id } }: Props): Promise<Metadata> {
  try {
    const supabase = createSupabaseServer();
    const { data } = await supabase
      .from("snippets")
      .select("title, description, language, tags, users(github_username)")
      .eq("id", id)
      .single();

    if (!data) {
      return { title: "Snippet Not Found | DevCommons" };
    }

    const snippet = data as any;
    const author = snippet.users?.github_username || "DevCommons Community";
    const config = detectAgentConfig(snippet.title, snippet.language);
    const badgeText = config ? config.badgeText : "Code Snippet";

    const ogUrl = new URL("https://devcommons.uz/api/og");
    ogUrl.searchParams.set("title", snippet.title);
    ogUrl.searchParams.set("category", snippet.language || "Code");
    ogUrl.searchParams.set("badge", badgeText);
    ogUrl.searchParams.set("author", author);

    const title = `${snippet.title} (${badgeText}) | DevCommons`;
    const description = snippet.description || `Production-ready ${snippet.language} ${badgeText} by ${author}. Discover and fork AI workflows on DevCommons.`;

    return {
      title,
      description,
      keywords: Array.isArray(snippet.tags) ? snippet.tags : [snippet.language, "AI workflow", "DevCommons", "cursorrules", "prompts"],
      authors: [{ name: author }],
      openGraph: {
        title,
        description,
        type: "article",
        url: `https://devcommons.uz/snippets/${id}`,
        siteName: "DevCommons",
        images: [
          {
            url: ogUrl.toString(),
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogUrl.toString()],
      },
    };
  } catch (_err) {
    return { title: "DevCommons — Shared library for code, prompts & AI workflows" };
  }
}

export default async function SnippetDetailPage({ params: { id, locale } }: Props) {
  setRequestLocale(locale);
  const t = await getTranslations("Actions");
  const supabase = createSupabaseServer();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: snippetRaw, error } = await supabase
    .from("snippets")
    .select(`
      *,
      users (
        github_username,
        avatar_url
      )
    `)
    .eq("id", id)
    .single();

  if (error || !snippetRaw) notFound();

  // Map user data
  const snippet = {
    ...snippetRaw,
    author_name: snippetRaw.users?.github_username,
    author_avatar: snippetRaw.users?.avatar_url,
  };

  const isAuthor = user?.id === snippet.author_id;

  // Increment view count (service_role — RPC anon'dan revoke qilingan)
  const admin = createSupabaseAdmin();
  if (admin) {
    const { error: viewErr } = await admin.rpc("increment_view_count", { table_name: "snippets", item_id: id });
    if (viewErr) console.error("increment_view_count failed:", viewErr);
  }

  const createdAt = new Date(snippet.created_at).toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Back */}
      <Link
        href="/snippets"
        className="group mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        {t("back_to_snippets")}
      </Link>

      {/* Header */}
      <div className="mb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand/10 border border-brand/20 px-3 py-1 text-sm font-semibold text-brand">
            <LanguageLogo language={snippet.language} className="h-4 w-4 shrink-0" />
            {snippet.language}
          </span>
          <AgentConfigBadge title={snippet.title} language={snippet.language} className="py-1 px-3 text-sm" />
          {snippet.is_verified && (
            <VerifiedBadge isVerified={snippet.is_verified} />
          )}
          <TrustBadges
            safety={scanRegistryPackage({
              content: snippet.code || "",
              files: [{ path: "snippet.txt", content: snippet.code || "", role: "code" }],
            })}
            tokenEstimate={estimateTokens(snippet.code || "")}
            locale={locale}
          />
          {snippet.tags?.map((tag: string) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg bg-ink/5 border border-line px-2.5 py-1 text-xs font-medium text-zinc-400"
            >
              <Tag className="h-3 w-3" />
              {tag}
            </span>
          ))}
        </div>

        <h1 className="text-2xl font-bold text-fg sm:text-3xl">{snippet.title}</h1>

        {snippet.description && (
          <p className="mt-3 text-zinc-400 leading-relaxed">{snippet.description}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-zinc-400">
          <span className="flex items-center gap-1.5">
            {snippet.author_avatar ? (
              <Image
                src={snippet.author_avatar}
                alt={snippet.author_name || "Author"}
                width={20}
                height={20}
                className="h-5 w-5 rounded-full"
              />
            ) : (
              <User className="h-4 w-4" />
            )}
            {snippet.author_name ? (
              <Link href={`/users/${snippet.author_name}`} className="hover:text-brand transition-colors">
                {snippet.author_name}
              </Link>
            ) : (
              "Anonymous"
            )}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            {createdAt}
          </span>
          <span className="flex items-center gap-1.5">
            👍 {snippet.votes || 0}
          </span>
          <UsageStatsBadge usedCount={(snippet as any).used_count} forksCount={(snippet as any).forks_count} />
          <BookmarkButton snippetId={snippet.id} />
          {snippet.author_name && snippet.author_name !== "DevCommons" && !isAuthor && (
            <SponsorButton authorName={snippet.author_name} />
          )}
          <ShareButton title={snippet.title} url={`/snippets/${snippet.id}`} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <VersionHistoryModal itemId={snippet.id} itemType="snippet" title={snippet.title} currentContent={snippet.code} currentVersion={(snippet as any).current_version || "v1"} />
          <ForkButton itemId={snippet.id} itemType="snippet" title={snippet.title} content={snippet.code} languageOrCategory={snippet.language} />
        </div>
      </div>

      {/* Code Block */}
      <div className="overflow-hidden rounded-2xl border border-line shadow-[0_0_30px_rgba(107,78,255,0.1)]">
        {/* Code header */}
        <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="h-3 w-3 rounded-full bg-red-500" />
              <div className="h-3 w-3 rounded-full bg-yellow-500" />
              <div className="h-3 w-3 rounded-full bg-green-500" />
            </div>
            <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
              <LanguageLogo language={snippet.language} className="h-3.5 w-3.5 shrink-0" />
              {snippet.language}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <EmbedButton snippetId={snippet.id} />
            <DownloadButton code={snippet.code} language={snippet.language} filename={`${snippet.title.replace(/\s+/g, '_')}`} itemId={snippet.id} itemType="snippet" />
            <CopyButton text={snippet.code} itemId={snippet.id} itemType="snippet" />
          </div>
        </div>

        {/* Code content */}
        <div className="overflow-x-auto bg-surface">
          <CodeHighlighter code={snippet.code} language={snippet.language} />
        </div>
      </div>

      <LivePreview code={snippet.code} language={snippet.language} />

      {/* AI & Rule Playground Simulator */}
      <div className="mt-10 mb-8 space-y-3">
        <div className="flex items-center gap-2 text-lg font-bold text-fg">
          <span className="text-xl">🧪</span>
          <span>Agent Rule & Kod Sinov Laboratoriyasi</span>
        </div>
        <p className="text-xs text-zinc-400">Ushbu konfiguratsiya qoida yoki kod namunasi qanday ishlashini derazadan chiqmay simulyatorda sinab ko&apos;ring:</p>
        <PromptPlayground
          initialSystemPrompt={snippet.code}
          initialModel="Cursor Agent Rules Validator"
          isEmbedded={true}
        />
      </div>

      {/* Footer actions */}
      <div className="mt-6 flex gap-3">
        <Link href="/snippets" className="btn-secondary">
          ← {t("all_list")}
        </Link>
        <Link href="/snippets/new" className="btn-primary">
          + {t("new_snippet")}
        </Link>
        {isAuthor && (
          <SnippetActions snippetId={snippet.id} locale={locale} />
        )}
        <ShareButton title={snippet.title} url={`/snippets/${snippet.id}`} />
      </div>

      {/* Comments */}
      <CommentsSection snippetId={snippet.id} />
    </div>
  );
}
