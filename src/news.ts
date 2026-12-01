import { getEmDashCollection, getEmDashEntry, getRequestContext, type ImageValue, type PortableTextBlock } from "emdash";
import { getDb } from "emdash/runtime";
import { env } from "cloudflare:workers";
import type { Lang } from "./site-v2";

export type NewsLang = Lang | "kk";

export interface NewsData {
  id: string;
  title: string;
  description: string;
  content: PortableTextBlock[];
  hero_image?: ImageValue;
  category: string;
  verification_status: string;
  source_urls?: string;
  author_name?: string;
  native_reviewed: boolean;
  slug: string;
  locale: string;
  publishedAt: Date;
  status: string;
}

export interface NewsSeoOverride {
  seoTitle?: string;
  seoDescription?: string;
  noIndex?: boolean;
}

interface NewsSummaryFields {
  slug: string;
  title: string;
  description: string;
  category: string;
}

interface NewsSummaryRow extends NewsSummaryFields {
  id: string;
  locale: string;
  status: string;
  deleted_at: string | null;
  published_at: string | null;
}

type NewsSummary = NewsSummaryFields & { publishedAt: string | null };

export const newsPath = (lang: NewsLang, slug?: string) =>
  `${lang === "en" ? "" : `/${lang}`}/news/${slug ? `${encodeURIComponent(slug)}/` : ""}`;

export async function listNews(lang: NewsLang, cursor?: string, limit = 20) {
  const result = await getEmDashCollection<"news", NewsData>("news", {
    locale: lang, status: "published", limit, cursor,
    orderBy: { published_at: "desc" },
  });
  if (result.error) throw result.error;
  return result;
}

// Match the published collection's ordering without loading Portable Text, bylines or media.
export async function listNewsSummaries(lang: NewsLang, limit: number): Promise<NewsSummary[]> {
  const db = (await getDb()).withTables<{ ec_news: NewsSummaryRow }>();
  return db.selectFrom("ec_news")
    .select(["slug", "title", "description", "category", "published_at as publishedAt"])
    .where("locale", "=", lang)
    .where("status", "=", "published")
    .where("deleted_at", "is", null)
    .orderBy("published_at", "desc")
    .orderBy("id", "desc")
    .limit(limit)
    .execute()
    .catch((error: unknown) => {
      if (error instanceof Error && /no such table: (?:main\.)?ec_news\b/.test(error.message)) return [];
      throw error;
    });
}

export async function listRelatedNewsCandidates(lang: NewsLang): Promise<NewsSummaryFields[]> {
  const context = getRequestContext();
  if (context?.editMode || context?.preview) {
    const { entries } = await listNews(lang, undefined, 60);
    return entries.map(({ data }) => data);
  }
  return listNewsSummaries(lang, 60);
}

export async function loadNewsEntry(lang: NewsLang, slug: string) {
  const { entry, error, isPreview } = await getEmDashEntry<"news", NewsData>("news", slug, { locale: lang });
  if (error) throw error;
  return entry && (isPreview || (entry.data.status === "published" && entry.data.locale === lang)) ? entry : null;
}

export async function resolveMediaPath(mediaId?: string): Promise<string | undefined> {
  if (!mediaId) return undefined;
  try {
    const db = (env as { DB?: D1Database } | undefined)?.DB;
    if (!db) return undefined;
    const row = await db
      .prepare(`SELECT storage_key FROM media WHERE id = ? LIMIT 1`)
      .bind(mediaId)
      .first<{ storage_key?: string | null }>();
    const key = row?.storage_key?.trim();
    return key ? `/_emdash/api/media/file/${encodeURIComponent(key)}` : undefined;
  } catch {
    return undefined;
  }
}

export async function loadNewsSeo(contentId: string): Promise<NewsSeoOverride> {
  if (!contentId) return {};
  try {
    const db = (env as { DB?: D1Database } | undefined)?.DB;
    if (!db) return {};
    const row = await db
      .prepare(
        `SELECT seo_title, seo_description, seo_no_index
         FROM _emdash_seo
         WHERE collection = 'news' AND content_id = ?
         LIMIT 1`
      )
      .bind(contentId)
      .first<{ seo_title?: string | null; seo_description?: string | null; seo_no_index?: number | null }>();
    if (!row) return {};
    return {
      seoTitle: row.seo_title?.trim() || undefined,
      seoDescription: row.seo_description?.trim() || undefined,
      noIndex: row.seo_no_index === 1,
    };
  } catch {
    return {};
  }
}

export const NEWS_COPY = {
  kk: { title: "Компания және маршрут жаңалықтары", lead: "Компания, маршрут және Орталық Азия нарығы туралы жаңалықтар.", empty: "Әзірге жарияланған жаңалық жоқ.", back: "Жаңалықтарға оралу", next: "Келесі бет", sources: "Дереккөздер", verification: "Тексеру мәртебесі", category: "Санат" },
  zh: { title: "公司与路线动态", lead: "公司进展、路线变化与中亚市场观察。每篇新闻保留来源与核验状态。", empty: "暂时没有已发布的新闻。", back: "返回新闻", next: "下一页", sources: "信息来源", verification: "核验状态", category: "新闻分类" },
  en: { title: "Company and route updates", lead: "Company news, route updates and Central Asia market observations, with sources and verification status.", empty: "No news has been published yet.", back: "Back to news", next: "Next page", sources: "Sources", verification: "Verification", category: "Category" },
  ru: { title: "Новости компании и маршрутов", lead: "Новости компании, изменения маршрутов и обзоры рынка Центральной Азии с указанием источников и статуса проверки.", empty: "Опубликованных новостей пока нет.", back: "Все новости", next: "Следующая страница", sources: "Источники", verification: "Проверка", category: "Категория" },
} as const;

export function newsLabel(value: string, lang: NewsLang): string {
  const labels: Record<string, Record<NewsLang, string>> = {
    "公司动态": { kk: "Компания жаңалықтары", zh: "公司动态", en: "Company", ru: "Компания" },
    "路线动态": { kk: "Маршрут жаңалықтары", zh: "路线动态", en: "Routes", ru: "Маршруты" },
    "市场观察": { kk: "Нарық шолуы", zh: "市场观察", en: "Market", ru: "Рынок" },
    "行业分析": { kk: "Салалық талдау", zh: "行业分析", en: "Analysis", ru: "Аналитика" },
    "待核验": { kk: "Тексерілуде", zh: "待核验", en: "Pending verification", ru: "Ожидает проверки" },
    "公司一手信息": { kk: "Компания дерегі", zh: "公司一手信息", en: "Company source", ru: "Информация компании" },
    "公开来源已核验": { kk: "Ашық дереккөз тексерілді", zh: "公开来源已核验", en: "Verified public source", ru: "Проверенный открытый источник" },
    "分析观点": { kk: "Талдау", zh: "分析观点", en: "Analysis", ru: "Аналитическое мнение" },
  };
  return labels[value]?.[lang] ?? value;
}

export function sourceUrls(value?: string): string[] {
  return (value ?? "").split(/\r?\n/).map((url) => url.trim()).filter((url) => {
    try { return ["https:", "http:"].includes(new URL(url).protocol); } catch { return false; }
  });
}
