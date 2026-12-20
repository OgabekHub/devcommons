import { isSupabaseConfigured, createSupabasePublic } from "@/lib/supabase-server";
import { LIST_PAGE_SIZE } from "@/lib/list-shared";
import type { Snippet } from "@/types/database";
import { getTranslations, setRequestLocale } from "next-intl/server";
import dynamic from 'next/dynamic';
import { Code2 } from "lucide-react";

// Lazy load client component
const SnippetsClient = dynamic(() => import('@/components/SnippetsClient'), {
  ssr: false,
  loading: () => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="card h-48 animate-pulse" />
      ))}
    </div>
  )
});

export const revalidate = 60;

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }) {
  const t = await getTranslations({ locale, namespace: "Snippets" });
  return {
    title: t("meta_title"),
    description: t("meta_description"),
  };
}

export default async function SnippetsPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Snippets");
  let snippets: Snippet[] = [];
  let total = 0;
  let error: string | null = null;

  if (isSupabaseConfigured) {
    try {
      const supabase = createSupabasePublic();
      // Faqat 1-sahifa — qolganini client /api/list orqali sahifalab oladi
      const { data, count, error: dbError } = await supabase
        .from("snippets")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .limit(LIST_PAGE_SIZE)
        .returns<Snippet[]>();

      if (dbError) error = dbError.message;
      else {
        snippets = data ?? [];
        total = count ?? snippets.length;
      }
    } catch (e) {
      error = e instanceof Error ? e.message : "Noma'lum xato yuz berdi";
    }
  } else {
    error = "supabase_not_configured";
  }

  if (error === "supabase_not_configured") {
    return (
      <div className="card border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-orange-500/5 p-10 text-center">
        <div className="mx-auto mb-5 inline-flex rounded-2xl bg-amber-500/10 p-4">
          <Code2 className="h-7 w-7 text-amber-500" />
        </div>
        <h2 className="mb-2 text-xl font-bold text-amber-400">{t("supabase_error_title")}</h2>
        <p className="mx-auto max-w-md text-sm text-amber-300/80">
          {t("supabase_error_desc1")} <code className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-xs text-amber-200">.env.local</code> {t("supabase_error_desc2")}
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card border-red-500/20 bg-red-500/10 p-10 text-center">
        <h2 className="mb-2 text-xl font-bold text-red-400">Xato</h2>
        <p className="text-sm text-red-300">{error}</p>
      </div>
    );
  }

  return (
    <SnippetsClient
      snippets={snippets}
      initialTotal={total}
      labels={{
        search_placeholder: t("search_placeholder"),
        btn_add: t("btn_add"),
        badge: t("badge"),
        title: t("title"),
        subtitle: t("subtitle"),
      }}
    />
  );
}
