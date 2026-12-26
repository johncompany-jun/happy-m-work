// src/lib/blog-data.ts
import type { BlogDetail as MicroBlogDetail, BlogSummary as MicroBlogSummary } from './microcms';
import {
  fetchBlogSummaries as fetchMicroSummaries,
  fetchBlogDetail as fetchMicroDetail,
  fetchBlogSlugs as fetchMicroSlugs,
  fetchAllBlogDetails as fetchMicroAllDetails,
  isMicroCMSEnabled,
} from './microcms';

// Phase F/G 戦略整合性クリーンアップ対象(public/.htaccess で301送出済)
// microCMS側はpublishedのままなので、ビルド時に除外して重複ページ/sitemap汚染を防ぐ
const EXCLUDED_SLUGS = new Set<string>([
  // Phase F (2026-12-16) 物販系6本
  'freelance-dual-display-setup-2026',
  'freelance-online-meeting-lighting-2026',
  'freelance-webcam-for-online-meetings-2026',
  'freelance-workspace-setup-2026',
  'freelance-telework-microphone-comparison-2026',
  'digital-nomad-tools-2026',
  // Phase G (2026-12-24) AI技術解説/ツール比較 28本
  'claude-md-cursor-rules-design-guide-2026',
  'mcp-model-context-protocol-intro-2026',
  'notion-ai-mastery-2026',
  'ai-translation-tools-comparison-2026',
  'langgraph-agent-building-intro-2026',
  'openai-agents-sdk-intro-2026',
  'microsoft-copilot-vs-google-gemini-2026',
  'v0-bolt-nocode-ai-development-2026',
  'perplexity-vs-felo-search-ai-2026',
  'github-copilot-mastery-2026',
  'cursor-composer-agent-guide-2026',
  'whisper-local-transcription-2026',
  'ai-image-generation-tools-comparison-2026',
  'ai-projects-gpt-claude-gemini-gems-2026',
  'chatgpt-code-review-practice-2026',
  'ai-era-newbie-engineer-learning-2026',
  'prompt-engineering-intro-2026',
  'chatgpt-meeting-minutes-automation-2026',
  'ai-automation-business-10-tasks-2026',
  'vector-database-intro-2026',
  'claude-api-slack-bot-2026',
  'rag-implementation-guide-engineer-2026',
  'vercel-ai-sdk-vs-langchain-2026',
  'ai-code-editor-comparison-2026',
  'chatgpt-claude-gemini-comparison-2026',
  'chatgpt-use-cases-2026-engineer',
  'ai-coding-tools-comparison-2026',
  'ai-development-efficiency-chatgpt-copilot-2026',
  // Phase G プログラミング技術解説 10本
  'backend-vs-frontend-complete-guide-2026',
  'docker-complete-guide-2026',
  'web-api-complete-guide-2026',
  'programming-language-guide-2026',
  'web-framework-comparison-2026',
  'engineer-portfolio-complete-guide-2026',
  'engineer-learning-resources-2026',
  'server-guide-for-side-business-2026',
  'domain-registration-guide-2026',
  'freelance-nodejs-server-comparison-2026',
  // Phase G 周辺機器・VPN 5本 (microphone-comparison は Phase F と重複)
  'nordvpn-vs-millenvpn-detailed-2026',
  'freelance-vpn-dedicated-ip-2026',
  'engineer-vpn-comparison-2026',
  'freelance-project-management-tools-2026',
]);

export function isExcludedSlug(slug: string): boolean {
  return EXCLUDED_SLUGS.has(slug);
}

// （任意）ローカルMD記事を使う場合の型
export interface LocalEntry {
  data: {
    title: string;
    description: string;
    pubDate: Date;
    updatedDate?: Date | null;
    heroImage?: string | null;
    category?: string | null;
    slug: string;
  };
  render: () => Promise<{ Content: any }>;
}

export type BlogPostSummary =
  | (MicroBlogSummary & { source: 'microcms' })
  | ({
      source: 'local';
      slug: string;
      title: string;
      description: string;
      category: string | null;
      hashtag: string[];
      pubDate: Date;
      updatedDate: Date | null;
      heroImage: string | null;
      entry: LocalEntry;
    });

export type BlogPostDetail =
  | (MicroBlogDetail & { source: 'microcms' })
  | ({
      source: 'local';
      slug: string;
      title: string;
      description: string;
      category: string | null;
      hashtag: string[];
      pubDate: Date;
      updatedDate: Date | null;
      heroImage: string | null;
      entry: LocalEntry;
    });

// （任意）ローカルMDの読み込み（使わないなら空配列でOK）
async function getLocalEntries(): Promise<LocalEntry[]> {
  // 例: Astro content collections を使うならここで読み込む
  // const posts = await getCollection('blog');
  // return posts as unknown as LocalEntry[];
  return [];
}

export async function getAllPostSummaries(): Promise<BlogPostSummary[]> {
  const results: BlogPostSummary[] = [];

  // 1) microCMS 側（全件 + 新しい順で取得）
  if (isMicroCMSEnabled()) {
    const micro = await fetchMicroSummaries(); // ← ここが全件ページネーション対応版
    results.push(
      ...micro.map((m) => ({
        ...m,
        source: 'microcms' as const,
      })),
    );
  }

  // 2) ローカルMD側（必要なら）
  const local = await getLocalEntries();
  results.push(
    ...local.map((e) => ({
      source: 'local' as const,
      slug: e.data.slug,
      title: e.data.title,
      description: e.data.description,
      category: e.data.category ?? null,
      hashtag: [],
      pubDate: e.data.pubDate,
      updatedDate: e.data.updatedDate ?? null,
      heroImage: e.data.heroImage ?? null,
      entry: e,
    })),
  );

  // 公開日時の降順で返す
  return results
    .filter((p) => !EXCLUDED_SLUGS.has(p.slug))
    .sort((a, b) => {
      const da = a.pubDate.valueOf();
      const db = b.pubDate.valueOf();
      return db - da;
    });
}

export async function getAllPostDetails(): Promise<BlogPostDetail[]> {
  const results: BlogPostDetail[] = [];

  if (isMicroCMSEnabled()) {
    const micro = await fetchMicroAllDetails();
    results.push(...micro.map((m) => ({ ...m, source: 'microcms' as const })));
  }

  const local = await getLocalEntries();
  results.push(
    ...local.map((e) => ({
      source: 'local' as const,
      slug: e.data.slug,
      title: e.data.title,
      description: e.data.description,
      category: e.data.category ?? null,
      hashtag: [],
      pubDate: e.data.pubDate,
      updatedDate: e.data.updatedDate ?? null,
      heroImage: e.data.heroImage ?? null,
      entry: e,
    }))
  );

  return results.filter((p) => !EXCLUDED_SLUGS.has(p.slug));
}

export async function getBlogSlugs(): Promise<string[]> {
  const slugs: string[] = [];

  if (isMicroCMSEnabled()) {
    const ms = await fetchMicroSlugs(); // ← ここも全件版
    slugs.push(...ms);
  }

  const local = await getLocalEntries();
  slugs.push(...local.map((e) => e.data.slug));

  // 重複除去 + 除外対象をフィルタ
  return Array.from(new Set(slugs)).filter((s) => !EXCLUDED_SLUGS.has(s));
}

export async function getBlogDetail(slug: string): Promise<BlogPostDetail> {
  // まず microCMS を見る
  if (isMicroCMSEnabled()) {
    try {
      const d = await fetchMicroDetail(slug);
      return { ...d, source: 'microcms' as const };
    } catch {
      // microCMS に無ければローカルを探す
    }
  }

  const local = await getLocalEntries();
  const hit = local.find((e) => e.data.slug === slug);
  if (!hit) {
    throw new Error(`記事が見つかりませんでした（slug: ${slug}）`);
  }
  return {
    source: 'local',
    slug: hit.data.slug,
    title: hit.data.title,
    description: hit.data.description,
    category: hit.data.category ?? null,
    hashtag: [],
    pubDate: hit.data.pubDate,
    updatedDate: hit.data.updatedDate ?? null,
    heroImage: hit.data.heroImage ?? null,
    entry: hit,
  };
}

export async function getRelatedPosts(
  currentSlug: string,
  category: string | null,
  limit = 4
): Promise<BlogPostSummary[]> {
  const all = await getAllPostSummaries();
  const sameCategory = category
    ? all.filter((p) => p.category === category && p.slug !== currentSlug)
    : [];

  if (sameCategory.length >= limit) {
    return sameCategory.slice(0, limit);
  }

  // 同カテゴリで足りなければ他カテゴリの最新で補完
  const others = all.filter(
    (p) => p.slug !== currentSlug && !sameCategory.some((s) => s.slug === p.slug)
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export async function getPostSummariesByCategory(): Promise<Record<string, BlogPostSummary[]>> {
  const posts = await getAllPostSummaries();

  return posts.reduce<Record<string, BlogPostSummary[]>>((acc, post) => {
    if (!post.category) {
      return acc;
    }

    if (!acc[post.category]) {
      acc[post.category] = [];
    }

    acc[post.category].push(post);
    return acc;
  }, {});
}

export async function getPostSummariesByTag(): Promise<Record<string, BlogPostSummary[]>> {
  const posts = await getAllPostSummaries();

  return posts.reduce<Record<string, BlogPostSummary[]>>((acc, post) => {
    for (const tag of post.hashtag ?? []) {
      if (!acc[tag]) acc[tag] = [];
      acc[tag].push(post);
    }
    return acc;
  }, {});
}

export async function getAllTags(): Promise<string[]> {
  const byTag = await getPostSummariesByTag();
  return Object.keys(byTag).sort();
}
