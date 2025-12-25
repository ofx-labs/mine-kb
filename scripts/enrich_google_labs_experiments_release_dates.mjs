/**
 * 为 Google Labs Experiments 清单补充：
 * - 中文简介（基于 subtitle 的简短翻译/改写）
 * - 首次发布时间（从目标页面提取 datePublished / article:published_time / JSON-LD 等；提取不到则为空）
 *
 * 输入：
 * - docs/google_labs_experiments.json
 *
 * 输出：
 * - docs/GOOGLE_LABS_EXPERIMENTS_ZH_WITH_RELEASE_DATES.md
 * - docs/google_labs_experiments_zh_enriched.json
 *
 * 用法：
 *   node scripts/enrich_google_labs_experiments_release_dates.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "docs");
const IN_JSON = path.join(DOCS_DIR, "google_labs_experiments.json");

// 人工整理的“一句话中文简介”（避免劣质机翻 / 误加信息）
// 说明：优先复述原 subtitle 的含义，不额外引入新事实。
const ZH_INTRO_BY_TITLE = {
  CC: "Gmail 里的实验性 AI 邮件助理：每天提供个性化摘要，也可随时发邮件向它求助。",
  Disco: "用于测试网页端 AI 新功能的实验场（例如用 Gemini 把多个标签页“混合”成自定义应用）。",
  Doppl: "实验性穿搭/试穿应用：发现并试穿个性化造型，并可进一步购买相关搭配。",
  "Google app for Windows": "Windows 端的 Google 实验入口：快捷键快速搜索屏幕内容、找文件、使用 AI Mode 等。",
  Pomelli: "实验性 AI 营销内容工具：帮助批量生成可扩展、符合品牌调性的内容。",
  Mixboard: "实验性 AI 概念板：用于探索、扩展与打磨想法（头脑风暴与概念整理）。",
  Opal: "用自然语言快速搭建、编辑并分享 AI 小应用（mini-app）。",
  "Learn Your Way": "把内容转换成更动态、更具互动性、并可个性化的学习体验。",
  "Music AI Sandbox": "面向音乐人/制作人/词曲作者的实验性 AI 工具套件，用来增强创作流程。",
  Stax: "AI 评测工具链：用于评估与验证模型/应用表现，帮助更稳健地构建 AI 产品。",
  "Moving Archives": "Google Arts & Culture 实验：用 Veo/Gemini 等让档案影像“活起来”。",
  Portraits: "“AI 教练”式知识陪练：把专家知识做成个性化 AI 互动体验（从特定专家合作开始）。",
  Flow: "AI 影视创作工具：用 Veo 等模型生成并保持一致性的镜头/场景/故事。",
  "Project Mariner": "研究原型：探索人类与 AI 代理的交互未来（从浏览器使用场景切入）。",
  "SynthID Detector": "上传图片/音频/视频，检测是否由 Google AI 生成（基于 SynthID 相关能力）。",
  Stitch: "把文本或图片提示变成 UI 设计与前端代码，并可对话式迭代，支持导出到 Figma。",
  Jules: "异步 AI 编程助理：在 GitHub 工作流中自动处理修 Bug、写测试、加功能等任务。",
  Sparkify: "浏览由 Gemini/Veo 等生成的短视频内容与示例，探索生成式创作能力。",
  "AI-first Colab": "AI 优先的 Colab 体验：可在笔记本中协助修错、改写与转换代码，加速解决问题。",
  "Little Language Lessons": "基于 Gemini 的“微课式”语言学习小实验集合。",
  "AI Mode": "搜索领域的新实验：用更强推理/思考能力来回答更难的问题。",
  "Career Dreamer": "实验性职业探索工具：用 AI 基于技能与兴趣帮你探索潜在职业方向。",
  "Daily Listen": "Discover 的实验性短音频节目：用 AI 为你生成“每日收听”。",
  Whisk: "实验性创作工具：用“图片作为提示”来生成/可视化想法与故事。",
  NotebookLM: "面向阅读与理解的工具：帮助你消化并掌握对你重要的信息。",
  "Project Astra": "研究原型：探索“通用 AI 助手”的未来能力与交互方式。",
  VideoFX: "Google Labs 的 AI 视频生成工具（基于 DeepMind 的 Veo 系列模型）。",
  "AI Overviews in Search": "在搜索中引入生成式 AI：让 Google 帮你完成检索与摘要整合。",
  "Learn About": "对话式学习工具：用 AI 按自己的节奏更轻松地学习新主题。",
  ImageFX: "文本生成图片：把文字转成图像并进行探索式创作。",
  "Ask Photos": "用 Gemini 帮你“问照片”：通过自然语言更智能地搜索与理解相册内容。",
  TextFX: "输入一个词生成多种创意语言表达，面向说唱/写作等文字创作者。",
  "Gen AI in Chrome": "Chrome 的生成式 AI 功能集合：整理标签页、生成主题、辅助写作等。",
  "Help Me Script": "把文本需求转换成 Google Home 的家庭自动化脚本。",
  "Firebase Studio": "用 Firebase 构建全栈 AI 应用的开发环境/工作台。",
  "/Code": "面向开发者的 AI 实验集合（开发与原型类项目入口）。",
  Illuminate: "把学术论文一键转换成 AI 生成的“对话式讨论”，提升阅读理解体验。",
  MusicFX: "音乐生成/混音类工具：用于生成节拍与音乐片段（含 DJ/混音玩法）。",
  "Conversational AI on YouTube": "YouTube 的对话式 AI 功能：回答你正在看的视频相关问题并推荐内容等。",
  "Google Vids": "面向工作场景的 AI 视频创作工具。",
  GenType: "生成式字体/字母表工具：生成、微调并下载独特的 AI 字母造型。",
  "National Gallery Mixtape": "Google Arts & Culture 实验：受名画启发生成个性化配乐/混音。",
  "Talking Tours": "Google Arts & Culture 实验：在街景中用 AI 音频“导览”文化地标。",
  "Food Mood": "Google Arts & Culture 实验：根据“情绪/灵感”生成创意融合菜谱。",
  "Say What You See": "Google Arts & Culture 实验：训练提示词能力与图像理解/解读能力。",
};

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithHeaders(url) {
  const res = await fetch(url, {
    redirect: "follow",
    headers: {
      "user-agent": "node-fetch (labs.google experiments stats)",
      accept: "text/html,application/json,*/*",
    },
  });
  const text = await res.text();
  return { url: res.url, status: res.status, headers: res.headers, text };
}

async function fetchWaybackFirstSnapshotDate(url) {
  // CDX API：返回最早一次抓取时间（可作为“首次公开可追溯时间”的弱代理）
  // 文档：https://github.com/internetarchive/wayback/tree/master/wayback-cdx-server
  const cdxUrl =
    "https://web.archive.org/cdx/search/cdx" +
    `?url=${encodeURIComponent(url)}` +
    "&output=json&fl=timestamp" +
    "&filter=statuscode:200" +
    "&collapse=digest" +
    "&limit=1&sort=asc";

  const res = await fetch(cdxUrl, {
    headers: { "user-agent": "node-fetch (labs.google experiments stats)" },
  });
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) return null;
  const ts = data[1][0];
  if (!ts || !/^\d{14}$/.test(ts)) return null;
  return `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
}

function waybackCandidates(url) {
  const u = String(url || "").trim();
  if (!u) return [];

  const out = new Set();
  const add = (x) => {
    if (!x) return;
    out.add(x);
  };

  add(u);

  // Strip fragment (archive ignores it anyway)
  add(u.split("#")[0]);

  // Strip querystring
  add(u.split("?")[0]);

  // Toggle trailing slash for the base and query-stripped forms
  for (const base of [u, u.split("#")[0], u.split("?")[0]]) {
    if (!base) continue;
    if (base.endsWith("/")) add(base.slice(0, -1));
    else add(`${base}/`);
  }

  return [...out];
}

function firstMatch(regex, text) {
  const m = text.match(regex);
  return m ? m[1] : null;
}

function extractDateCandidates(html) {
  const candidates = [];

  // Common meta tags
  const ogPub = firstMatch(/<meta[^>]+property=[\"']article:published_time[\"'][^>]+content=[\"']([^\"']+)[\"'][^>]*>/i, html);
  if (ogPub) candidates.push(ogPub);
  const metaPub = firstMatch(/<meta[^>]+name=[\"']pubdate[\"'][^>]+content=[\"']([^\"']+)[\"'][^>]*>/i, html);
  if (metaPub) candidates.push(metaPub);
  const itemprop = firstMatch(/<meta[^>]+itemprop=[\"']datePublished[\"'][^>]+content=[\"']([^\"']+)[\"'][^>]*>/i, html);
  if (itemprop) candidates.push(itemprop);

  // JSON-LD datePublished
  // Keep it simple: scan for "datePublished":"..."
  const jsonLd = [...html.matchAll(/\"datePublished\"\\s*:\\s*\"([^\"]+)\"/gi)].map((m) => m[1]);
  candidates.push(...jsonLd);

  // time datetime
  const timeDt = [...html.matchAll(/<time[^>]+datetime=[\"']([^\"']+)[\"'][^>]*>/gi)].map((m) => m[1]);
  candidates.push(...timeDt);

  // Remove obvious non-dates and normalize
  const cleaned = [];
  for (const c of candidates) {
    if (!c) continue;
    const s = String(c).trim();
    if (!s) continue;
    // Filter out very short / non-date-like strings
    if (!/[0-9]{4}/.test(s)) continue;
    cleaned.push(s);
  }
  return [...new Set(cleaned)];
}

function pickBestDate(candidates) {
  // Prefer ISO-like YYYY-MM-DD
  const iso = candidates.find((c) => /^\\d{4}-\\d{2}-\\d{2}/.test(c));
  if (iso) return iso.slice(0, 10);

  // Try parseable dates
  const parsed = [];
  for (const c of candidates) {
    const d = new Date(c);
    if (!Number.isNaN(d.getTime())) parsed.push(d);
  }
  if (parsed.length === 0) return null;
  parsed.sort((a, b) => a.getTime() - b.getTime());
  // "首次发布时间" => 取最早
  const earliest = parsed[0].toISOString().slice(0, 10);
  return earliest;
}

function zhIntroFromSubtitle(subtitle) {
  // 兜底：如果缺少人工映射，返回原文（避免生成错误中文）
  const s = String(subtitle || "").trim();
  return s ? `${s}` : "";
}

function renderMarkdown(meta) {
  const lines = [];
  lines.push("## Google Labs Experiments（应用清单）- 中文简介 + 首次发布时间");
  lines.push("");
  lines.push(`- **数据来源页面**: \`${meta.pageUrl}\``);
  lines.push(`- **抓取时间(UTC)**: \`${meta.fetchedAt}\``);
  lines.push("");
  lines.push("### 说明");
  lines.push("");
  lines.push("- **首次发布时间**：优先从官方页面提取 `datePublished` / `article:published_time` / JSON-LD 等公开发布时间字段。若目标页不提供公开发布日期，则改用 **Internet Archive（Wayback）最早收录日期** 作为“首次公开可追溯时间”（已在来源中注明）。");
  lines.push("");
  lines.push("### 清单");
  lines.push("");
  lines.push("| # | 应用 | 中文简介 | 首次发布时间 | 来源 |");
  lines.push("|---:|---|---|---|---|");
  for (const it of meta.items) {
    const title = String(it.title || "").replaceAll("|", "\\|");
    const intro = String(it.zhIntro || "").replaceAll("|", "\\|");
    const date = it.firstPublishedDate ? `\`${it.firstPublishedDate}\`` : "未找到";
    const source = String(it.firstPublishedSource || it.sourceUrl || "").replaceAll("|", "\\|");
    lines.push(`| ${it.index} | ${title} | ${intro} | ${date} | ${source} |`);
  }
  lines.push("");
  return lines.join("\n");
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  let active = 0;

  return await new Promise((resolve, reject) => {
    const launch = () => {
      while (active < limit && next < items.length) {
        const idx = next++;
        active++;
        Promise.resolve(fn(items[idx], idx))
          .then((res) => {
            results[idx] = res;
            active--;
            if (next >= items.length && active === 0) resolve(results);
            else launch();
          })
          .catch(reject);
      }
    };
    launch();
  });
}

async function main() {
  ensureDir(DOCS_DIR);
  const input = JSON.parse(fs.readFileSync(IN_JSON, "utf-8"));

  // 为了速度与稳定性：只对“明显是文章页”的链接尝试解析 datePublished；
  // 其余一律用 Wayback 首次收录时间作为“首次公开可追溯时间”。
  const CONCURRENCY = 6;
  const outItems = await mapLimit(input.items, CONCURRENCY, async (it, idx) => {
    const sourceUrl = it.buttonLink;
    const titleKey = String(it.title || "").trim();
    let finalUrl = sourceUrl;
    let firstPublishedDate = null;
    let firstPublishedSource = null;

    const looksLikeArticle =
      /blog\.google\/products\//i.test(sourceUrl) ||
      /developers\.googleblog\.com\//i.test(sourceUrl) ||
      /developers\.google\.com\/blog\//i.test(sourceUrl);

    if (looksLikeArticle) {
      try {
        const { url, status, text } = await fetchWithHeaders(sourceUrl);
        finalUrl = url || sourceUrl;
        const candidates = extractDateCandidates(text);
        firstPublishedDate = pickBestDate(candidates);
        if (firstPublishedDate) firstPublishedSource = `page:${finalUrl}`;
        if (status === 429) await sleep(1200);
      } catch {
        // ignore
      }
    }

    if (!firstPublishedDate) {
      const candidates = waybackCandidates(sourceUrl);
      for (const cand of candidates) {
        const waybackDate = await fetchWaybackFirstSnapshotDate(cand);
        if (waybackDate) {
          firstPublishedDate = waybackDate;
          firstPublishedSource = `wayback:${cand}`;
          break;
        }
      }
    }

    if ((idx + 1) % 10 === 0) {
      console.log(`progress ${idx + 1}/${input.items.length}`);
    }

    return {
      index: it.index,
      title: it.title,
      subtitle: it.subtitle,
      zhIntro: ZH_INTRO_BY_TITLE[titleKey] || zhIntroFromSubtitle(it.subtitle) || "",
      firstPublishedDate,
      firstPublishedSource,
      sourceUrl: finalUrl,
    };
  });

  const enriched = {
    fetchedAt: new Date().toISOString(),
    pageUrl: input.pageUrl,
    items: outItems,
  };

  const outJson = path.join(DOCS_DIR, "google_labs_experiments_zh_enriched.json");
  fs.writeFileSync(outJson, JSON.stringify(enriched, null, 2) + "\n", "utf-8");

  const outMd = path.join(DOCS_DIR, "GOOGLE_LABS_EXPERIMENTS_ZH_WITH_RELEASE_DATES.md");
  fs.writeFileSync(outMd, renderMarkdown(enriched) + "\n", "utf-8");

  console.log(`wrote=${path.relative(ROOT, outMd)}`);
  console.log(`wrote=${path.relative(ROOT, outJson)}`);
}

main().catch((e) => {
  console.error(e?.stack || String(e));
  process.exit(1);
});

