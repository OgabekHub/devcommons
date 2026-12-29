import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase-server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Calendar, Sparkles, User, Tag, Bot } from "lucide-react";
import { Link } from "@/i18n/routing";
import CopyButton from "@/components/CopyButton";
import PromptActions from "@/components/PromptActions";
import BookmarkButton from "@/components/BookmarkButton";
import SponsorButton from "@/components/SponsorButton";
import CommentsSection from "@/components/CommentsSection";
import ShareButton from "@/components/ShareButton";
import UsageStatsBadge from "@/components/UsageStatsBadge";
import ForkButton from "@/components/ForkButton";
import VersionHistoryModal from "@/components/VersionHistoryModal";
import PromptPlayground from "@/components/PromptPlayground";
import VerifiedBadge from "@/components/VerifiedBadge";
import TrustBadges from "@/components/TrustBadges";
import { scanRegistryPackage, estimateTokens } from "@/lib/registry";

interface Props {
  params: { id: string; locale: string };
}

export async function generateMetadata({ params: { id } }: Props): Promise<Metadata> {
  try {
    const supabase = createSupabaseServer();
    const { data } = await supabase
      .from("prompts")
      .select("title, description, category, ai_model, tags, users(github_username)")
      .eq("id", id)
      .single();

    if (!data) {
      return { title: "Prompt Not Found | DevCommons" };
    }

    const prompt = data as any;
    const author = prompt.users?.github_username || "DevCommons Community";
    const modelBadge = prompt.ai_model && prompt.ai_model !== "Any" ? `🤖 ${prompt.ai_model}` : "💬 AI Prompt";

    const ogUrl = new URL("https://devcommons.uz/api/og");
    ogUrl.searchParams.set("title", prompt.title);
    ogUrl.searchParams.set("category", prompt.category || "Prompt Engineering");
    ogUrl.searchParams.set("badge", modelBadge);
    ogUrl.searchParams.set("author", author);

    const title = `${prompt.title} (${modelBadge}) | DevCommons`;
    const description = prompt.description || `Production-ready AI prompt for ${prompt.category} by ${author}. Optimize your AI workflows on DevCommons.`;

    return {
      title,
      description,
      keywords: Array.isArray(prompt.tags) ? prompt.tags : [prompt.category, "AI prompt", "prompt engineering", "DevCommons", "ChatGPT", "Claude", "Cursor"],
      authors: [{ name: author }],
      openGraph: {
        title,
        description,
        type: "article",
        url: `https://devcommons.uz/prompts/${id}`,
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

export default async function PromptDetailPage({ params: { id, locale } }: Props) {
  setRequestLocale(locale);
  const t = await getTranslations("Actions");
  const tComp = await getTranslations("Components");
  const supabase = createSupabaseServer();

  const { data: { user } } = await supabase.auth.getUser();

  const { data: promptRaw, error } = await supabase
    .from("prompts")
    .select(`
      *,
      users (
        github_username,
        avatar_url
      )
    `)
    .eq("id", id)
    .single();

  if (error || !promptRaw) notFound();

  // Map user data
  const prompt = {
    ...promptRaw,
    author_name: promptRaw.users?.github_username,
    author_avatar: promptRaw.users?.avatar_url,
  };

  const isAuthor = user?.id === prompt.author_id;

  // Increment view count (service_role — RPC anon'dan revoke qilingan)
  const admin = createSupabaseAdmin();
  if (admin) {
    const { error: viewErr } = await admin.rpc("increment_view_count", { table_name: "prompts", item_id: id });
    if (viewErr) console.error("increment_view_count failed:", viewErr);
  }

  const createdAt = new Date(prompt.created_at).toLocaleDateString("uz-UZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Back */}
      <Link
        href="/prompts"
        className="group mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
        {t("back_to_prompts")}
      </Link>

      {/* Header */}
      <div className="mb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 px-3 py-1 text-sm font-semibold text-violet-400">
            <Sparkles className="h-3.5 w-3.5" />
            {prompt.category}
          </span>
          {prompt.ai_model && prompt.ai_model !== "Any" && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20 px-3 py-1 text-sm font-medium text-blue-400">
              <Bot className="h-3.5 w-3.5" />
              {prompt.ai_model}
            </span>
          )}
          {prompt.is_verified && (
            <VerifiedBadge isVerified={prompt.is_verified} />
          )}
          <TrustBadges
            safety={scanRegistryPackage({
              content: prompt.content || "",
              files: [{ path: "prompt.md", content: prompt.content || "", role: "prompt" }],
            })}
            tokenEstimate={estimateTokens(prompt.content || "")}
            locale={locale}
          />
          {prompt.tags?.map((tag: string) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg bg-ink/5 border border-line px-2.5 py-1 text-xs font-medium text-zinc-400"
            >
              <Tag className="h-3 w-3" />
              {tag}
            </span>
          ))}
        </div>

        <h1 className="text-2xl font-bold text-fg sm:text-3xl">{prompt.title}</h1>

        {prompt.description && (
          <p className="mt-3 text-zinc-400 leading-relaxed">{prompt.description}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-zinc-400">
          <span className="flex items-center gap-1.5">
            {prompt.author_avatar ? (
              <Image
                src={prompt.author_avatar}
                alt={prompt.author_name || "Author avatar"}
                width={20}
                height={20}
                unoptimized
                className="h-5 w-5 rounded-full"
              />
            ) : (
              <User className="h-4 w-4" />
            )}
            {prompt.author_name ? (
              <Link href={`/users/${prompt.author_name}`} className="hover:text-brand transition-colors">
                {prompt.author_name}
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
            👍 {prompt.votes || 0}
          </span>
          <UsageStatsBadge usedCount={(prompt as any).used_count} forksCount={(prompt as any).forks_count} />
          <BookmarkButton promptId={prompt.id} />
          {prompt.author_name && prompt.author_name !== "DevCommons" && !isAuthor && (
            <SponsorButton authorName={prompt.author_name} />
          )}
          <ShareButton title={prompt.title} url={`/prompts/${prompt.id}`} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <VersionHistoryModal itemId={prompt.id} itemType="prompt" title={prompt.title} currentContent={prompt.content} currentVersion={(prompt as any).current_version || "v1"} />
          <ForkButton itemId={prompt.id} itemType="prompt" title={prompt.title} content={prompt.content} languageOrCategory={prompt.category} />
        </div>
      </div>

      {/* Prompt content */}
      <div className="overflow-hidden rounded-2xl border border-line shadow-[0_0_30px_rgba(107,78,255,0.1)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-medium text-zinc-300">
            <Sparkles className="h-4 w-4 text-violet-500" />
            {tComp("prompt_text")}
          </span>
          <CopyButton text={prompt.content} label={tComp("copy_prompt")} itemId={prompt.id} itemType="prompt" />
        </div>

        {/* Content */}
        <div className="p-6 bg-surface">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
            {prompt.content}
          </p>
        </div>
      </div>

      {/* Interactive Prompt Playground */}
      <div className="mt-10 mb-8 space-y-3">
        <div className="flex items-center gap-2 text-lg font-bold text-fg">
          <span className="text-xl">🧪</span>
          <span>Jonli Sinov va Laboratoriya (Interactive Playground)</span>
        </div>
        <p className="text-xs text-zinc-400">Ushbu prompt qanday ishlashi hamda o&apos;zgaruvchilarga moslashuvini derazaning o&apos;zida sinab ko&apos;ring:</p>
        <PromptPlayground
          initialSystemPrompt={prompt.content}
          initialModel={prompt.ai_model && prompt.ai_model !== "Any" ? prompt.ai_model : "Claude 3.5 Sonnet"}
          isEmbedded={true}
        />
      </div>

      {/* Footer actions */}
      <div className="mt-6 flex gap-3">
        <Link href="/prompts" className="btn-secondary">
          ← {t("all_list")}
        </Link>
        <Link href="/prompts/new" className="btn-primary">
          + {t("new_prompt")}
        </Link>
        {isAuthor && (
          <PromptActions promptId={prompt.id} locale={locale} />
        )}
        <ShareButton title={prompt.title} url={`/prompts/${prompt.id}`} />
      </div>

      {/* Comments */}
      <CommentsSection promptId={prompt.id} />
    </div>
  );
}
