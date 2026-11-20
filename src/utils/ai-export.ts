import { getCollection } from "astro:content";
import { licenseConfig, profileConfig, siteConfig } from "@/config";

const NEWLINE = String.fromCharCode(10);

export interface AiPostMeta {
  slug: string;
  title: string;
  description: string;
  published: string;
  updated?: string;
  tags: string[];
  category: string;
  lang: string;
  sticky: number;
  characters: number;
  url: string;
  markdownUrl: string;
  sourcePath: string;
}

export interface AiPost extends AiPostMeta {
  body: string;
}

export interface AiPageEntry {
  title: string;
  url: string;
  description: string;
}

export interface AiCountEntry {
  name: string;
  count: number;
}

export interface AiCatalog {
  generatedAt: string;
  site: {
    name: string;
    subtitle: string;
    url: string;
    lang: string;
    author: string;
    bio: string;
    license: { name: string; url: string; enabled: boolean };
  };
  endpoints: {
    llms: string;
    llmsFull: string;
    agents: string;
    catalog: string;
    postMarkdownPattern: string;
  };
  pages: AiPageEntry[];
  posts: AiPostMeta[];
  tags: AiCountEntry[];
  categories: AiCountEntry[];
  stats: { posts: number; characters: number; tags: number; categories: number };
}

const PAGES: { title: string; path: string; description: string }[] = [
  { title: "首页", path: "/", description: "最新文章列表（分页）" },
  {
    title: "归档",
    path: "/archive/",
    description: "按时间归档的全部文章，含分类与标签入口",
  },
  { title: "关于", path: "/about/", description: "站点与作者介绍" },
  { title: "说说", path: "/status/", description: "短动态与状态更新" },
  { title: "我的收藏", path: "/favorites/", description: "收藏的站点与资源" },
];

export function getSiteUrl(): string {
  const configured = String(import.meta.env.SITE || siteConfig.url);
  let site = configured;
  while (site.endsWith("/")) {
    site = site.slice(0, -1);
  }
  return site;
}

function absolute(path: string): string {
  const normalized = path.charAt(0) === "/" ? path : "/" + path;
  return encodeURI(getSiteUrl() + normalized);
}

export function postPagePath(slug: string): string {
  return "/posts/" + slug + "/";
}

export function postMarkdownPath(slug: string): string {
  return "/ai/posts/" + slug + ".md";
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function getAiPosts(): Promise<AiPost[]> {
  const entries = await getCollection("posts", ({ data }) =>
    import.meta.env.PROD ? data.draft !== true : true,
  );

  const posts: AiPost[] = entries.map((entry) => {
    const body = (entry.body || "").trim();
    return {
      slug: entry.slug,
      title: entry.data.title,
      description: entry.data.description || "",
      published: toDateString(entry.data.published),
      updated: entry.data.updated ? toDateString(entry.data.updated) : undefined,
      tags: entry.data.tags || [],
      category: entry.data.category || "",
      lang: entry.data.lang || "",
      sticky: entry.data.sticky || 0,
      characters: body.length,
      url: absolute(postPagePath(entry.slug)),
      markdownUrl: absolute(postMarkdownPath(entry.slug)),
      sourcePath: "src/content/posts/" + entry.id,
      body,
    };
  });

  posts.sort((a, b) => {
    if (a.sticky !== b.sticky) {
      return b.sticky - a.sticky;
    }
    if (a.published !== b.published) {
      return a.published < b.published ? 1 : -1;
    }
    return a.title.localeCompare(b.title, "zh-CN");
  });

  return posts;
}

function toMeta(post: AiPost): AiPostMeta {
  return {
    slug: post.slug,
    title: post.title,
    description: post.description,
    published: post.published,
    updated: post.updated,
    tags: post.tags,
    category: post.category,
    lang: post.lang,
    sticky: post.sticky,
    characters: post.characters,
    url: post.url,
    markdownUrl: post.markdownUrl,
    sourcePath: post.sourcePath,
  };
}

function buildCounts(
  posts: AiPost[],
  pick: (post: AiPost) => string[],
): AiCountEntry[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const value of pick(post)) {
      if (!value) {
        continue;
      }
      counts.set(value, (counts.get(value) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-CN"));
}

export async function getAiCatalog(): Promise<AiCatalog> {
  const posts = await getAiPosts();
  const tags = buildCounts(posts, (post) => post.tags);
  const categories = buildCounts(posts, (post) => (post.category ? [post.category] : []));
  const characters = posts.reduce((total, post) => total + post.characters, 0);

  return {
    generatedAt: new Date().toISOString(),
    site: {
      name: siteConfig.title,
      subtitle: siteConfig.subtitle,
      url: absolute("/"),
      lang: siteConfig.lang,
      author: profileConfig.name,
      bio: profileConfig.bio || "",
      license: {
        name: licenseConfig.name,
        url: licenseConfig.url,
        enabled: licenseConfig.enable,
      },
    },
    endpoints: {
      llms: absolute("/llms.txt"),
      llmsFull: absolute("/llms-full.txt"),
      agents: absolute("/AGENTS.md"),
      catalog: absolute("/ai/catalog.json"),
      postMarkdownPattern: getSiteUrl() + "/ai/posts/{slug}.md",
    },
    pages: PAGES.map((page) => ({
      title: page.title,
      url: absolute(page.path),
      description: page.description,
    })),
    posts: posts.map(toMeta),
    tags,
    categories,
    stats: {
      posts: posts.length,
      characters,
      tags: tags.length,
      categories: categories.length,
    },
  };
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

export function renderPostMarkdown(post: AiPost): string {
  const frontMatter: string[] = [
    "---",
    "title: " + yamlString(post.title),
    "description: " + yamlString(post.description),
    "published: " + post.published,
  ];

  if (post.updated) {
    frontMatter.push("updated: " + post.updated);
  }
  if (post.tags.length > 0) {
    frontMatter.push("tags: [" + post.tags.map(yamlString).join(", ") + "]");
  }
  if (post.category) {
    frontMatter.push("category: " + yamlString(post.category));
  }
  if (post.lang) {
    frontMatter.push("lang: " + yamlString(post.lang));
  }
  frontMatter.push("canonical: " + yamlString(post.url), "---");

  return frontMatter.join(NEWLINE) + NEWLINE + NEWLINE + post.body + NEWLINE;
}

function metaSuffix(post: AiPostMeta): string {
  const parts: string[] = [post.published];
  if (post.tags.length > 0) {
    parts.push("标签：" + post.tags.join("、"));
  }
  if (post.category) {
    parts.push("分类：" + post.category);
  }
  return "（" + parts.join(" · ") + "）";
}

export function renderLlmsTxt(catalog: AiCatalog): string {
  const lines: string[] = [];

  lines.push("# " + catalog.site.name + " - " + catalog.site.subtitle, "");
  lines.push("> " + catalog.site.bio, "");
  lines.push("本站提供 AI 可直接读取的纯文本目录与 Markdown 原文，无需抓取 HTML。", "");
  lines.push("## 站点信息");
  lines.push("- 站点名称：" + catalog.site.name);
  lines.push("- 站点地址：" + catalog.site.url);
  lines.push("- 作者：" + catalog.site.author);
  lines.push("- 语言：" + catalog.site.lang);
  lines.push("- 文章总数：" + catalog.stats.posts);
  lines.push("- 授权：" + catalog.site.license.name + "（" + catalog.site.license.url + "）");
  lines.push("");
  lines.push("## 机器可读端点");
  lines.push("- 结构化目录（JSON）：" + catalog.endpoints.catalog);
  lines.push("- 全站文章全文：" + catalog.endpoints.llmsFull);
  lines.push("- Agent 读取说明：" + catalog.endpoints.agents);
  lines.push("- 单篇文章 Markdown：" + catalog.endpoints.postMarkdownPattern);
  lines.push("");
  lines.push("## 页面");
  for (const page of catalog.pages) {
    lines.push("- [" + page.title + "](" + page.url + ")：" + page.description);
  }
  lines.push("");
  lines.push("## 文章");
  for (const post of catalog.posts) {
    lines.push(
      "- [" +
        post.title +
        "](" +
        post.markdownUrl +
        ")：" +
        (post.description || "（无描述）") +
        metaSuffix(post),
    );
  }
  if (catalog.tags.length > 0) {
    lines.push("");
    lines.push("## 标签");
    for (const tag of catalog.tags) {
      lines.push(
        "- [" +
          tag.name +
          "](" +
          absolute("/archive/tag/" + tag.name + "/") +
          ")：" +
          tag.count +
          " 篇",
      );
    }
  }
  lines.push("");

  return lines.join(NEWLINE);
}

export function renderLlmsFullTxt(catalog: AiCatalog, posts: AiPost[]): string {
  const lines: string[] = [];

  lines.push("# " + catalog.site.name + " - " + catalog.site.subtitle, "");
  lines.push("> " + catalog.site.bio, "");
  lines.push(
    "> 本文件包含本站全部 " +
      posts.length +
      " 篇公开文章的 Markdown 全文，生成于 " +
      catalog.generatedAt +
      "。",
    "",
  );
  lines.push("- 站点：" + catalog.site.url);
  lines.push("- 结构化目录：" + catalog.endpoints.catalog);
  lines.push("- 纯文本目录：" + catalog.endpoints.llms);
  lines.push("- 单篇 Markdown：" + catalog.endpoints.postMarkdownPattern);
  lines.push("");

  for (const post of posts) {
    lines.push("---", "");
    lines.push("# " + post.title, "");
    lines.push("- URL：" + post.url);
    lines.push("- 发布日期：" + post.published);
    if (post.updated) {
      lines.push("- 更新日期：" + post.updated);
    }
    if (post.tags.length > 0) {
      lines.push("- 标签：" + post.tags.join("、"));
    }
    if (post.category) {
      lines.push("- 分类：" + post.category);
    }
    if (post.description) {
      lines.push("", "> " + post.description);
    }
    lines.push("", post.body, "");
  }

  return lines.join(NEWLINE);
}

export function renderAgentsMd(catalog: AiCatalog): string {
  const lines: string[] = [];

  lines.push("# AGENTS.md — 本站点的 AI 读取指南", "");
  lines.push(
    "> 本文档面向 AI Agent 与爬虫：本站已经准备好纯文本 / Markdown 导出，不需要解析任何 HTML 页面。",
    "",
  );
  lines.push("## 端点一览", "");
  lines.push("| 路径 | Content-Type | 说明 |");
  lines.push("|:--|:--|:--|");
  lines.push("| /llms.txt | text/plain | 站点目录（llms.txt 规范），包含页面与全部文章链接 |");
  lines.push("| /llms-full.txt | text/plain | 全站文章 Markdown 全文合集，适合一次读完全站 |");
  lines.push("| /ai/catalog.json | application/json | 结构化全站目录：站点信息、页面、文章元数据、标签、分类 |");
  lines.push("| /ai/posts/{slug}.md | text/markdown | 单篇文章 Markdown 原文（含 YAML frontmatter） |");
  lines.push("| /AGENTS.md | text/markdown | 本文档 |");
  lines.push("");
  lines.push("## 推荐读取顺序", "");
  lines.push("1. 读取 /llms.txt，了解站点结构并拿到全部文章列表。");
  lines.push(
    "2. 需要结构化数据时读取 /ai/catalog.json，其中每篇文章的 markdownUrl 指向其 Markdown 原文。",
  );
  lines.push("3. 只需要单篇文章时，直接请求 /ai/posts/{slug}.md。");
  lines.push("4. 需要一次拿到全站正文时，请求 /llms-full.txt。");
  lines.push("");
  lines.push("## 约定", "");
  lines.push(
    "- {slug} 与文章页面 URL 一致，例如 /posts/android/1/ 对应 /ai/posts/android/1.md。",
  );
  lines.push("- 草稿文章（draft: true）不会出现在任何导出文件中。");
  lines.push(
    "- Markdown 中的图片为相对路径，相对于文章源文件；需要图片时请访问对应 HTML 页面。",
  );
  lines.push(
    "- 文章内容按 " +
      catalog.site.license.name +
      " 授权（" +
      catalog.site.license.url +
      "），引用请注明来源与链接。",
  );
  lines.push("- 导出文件在每次构建时自动生成，与站点同步更新。");
  lines.push("");
  lines.push("## 当前统计", "");
  lines.push("- 文章数：" + catalog.stats.posts);
  lines.push("- 总字符数：" + catalog.stats.characters);
  lines.push("- 标签数：" + catalog.stats.tags);
  lines.push("- 分类数：" + catalog.stats.categories);
  lines.push("");

  return lines.join(NEWLINE);
}
