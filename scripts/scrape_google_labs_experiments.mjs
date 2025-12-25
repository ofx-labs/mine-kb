/**
 * 统计 https://labs.google/experiments 页面展示的全部应用（卡片）。
 *
 * 输出：
 * - docs/GOOGLE_LABS_EXPERIMENTS_STATS.md
 * - docs/google_labs_experiments.json
 *
 * 用法：
 *   node scripts/scrape_google_labs_experiments.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "docs");

const EXPERIMENTS_PAGE_URL = "https://labs.google/experiments";
const ORIGIN = "https://labs.google";

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function nowIso() {
  return new Date().toISOString();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      "user-agent": "curl/8 + node fetch (github.com/openai)",
      accept: "text/html,application/javascript,*/*",
    },
    redirect: "follow",
  });
  if (!res.ok) {
    throw new Error(`Fetch failed: ${res.status} ${res.statusText} (${url})`);
  }
  return await res.text();
}

function findMainBundleFromHtml(html) {
  // e.g. <script src="main-4YLPWQ3A.js" type="module"></script>
  const m = html.match(/\bsrc="(main-[A-Z0-9]+\.js)"/);
  if (!m) throw new Error("Cannot find main-*.js in HTML.");
  return m[1];
}

function extractBracketExpression(source, startIdx) {
  // startIdx points at the first character of the expression (e.g. '[')
  let i = startIdx;
  let depth = 0;
  let inStr = false;
  let strQuote = "";
  let esc = false;

  for (; i < source.length; i++) {
    const ch = source[i];

    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === "\\\\") {
        esc = true;
        continue;
      }
      if (ch === strQuote) {
        inStr = false;
        strQuote = "";
      }
      continue;
    }

    if (ch === "\"" || ch === "'") {
      inStr = true;
      strQuote = ch;
      continue;
    }

    if (ch === "[") {
      depth++;
    } else if (ch === "]") {
      depth--;
      if (depth === 0) {
        // include the closing ']'
        return source.slice(startIdx, i + 1);
      }
    }
  }

  throw new Error("Unterminated bracket expression while extracting Ci=[...]");
}

function extractCiArraySource(mainJs) {
  const marker = "Ci=[";
  const idx = mainJs.indexOf(marker);
  if (idx < 0) throw new Error("Cannot locate Ci=[ in main bundle.");
  const arrStart = idx + "Ci=".length; // points at '['
  const arrExpr = extractBracketExpression(mainJs, arrStart);
  return { idx, arrExpr };
}

function evalCiArray(arrExpr) {
  // Provide minimal stubs for identifiers referenced inside the data blob.
  // The blob typically references F.X and R.EXPERIMENTS in ga fields.
  const F = new Proxy(
    {},
    {
      get: (_t, p) => String(p),
    },
  );
  const R = new Proxy(
    {},
    {
      get: (_t, p) => String(p),
    },
  );

  const ctx = { Ci: undefined, F, R };
  vm.createContext(ctx);
  vm.runInContext(`Ci=${arrExpr}`, ctx, { timeout: 5000 });
  if (!Array.isArray(ctx.Ci)) throw new Error("Ci did not evaluate to an array.");
  return ctx.Ci;
}

function normalizeLink(link) {
  if (typeof link !== "string") return link;
  if (link.startsWith("/")) return `${ORIGIN}${link}`;
  return link;
}

function toStats(items) {
  const normalized = items.map((it, idx) => ({
    index: idx + 1,
    title: it?.title ?? "",
    subtitle: it?.subtitle ?? "",
    categories: Array.isArray(it?.categories) ? it.categories : [],
    buttonText: it?.buttonText ?? "",
    buttonLink: normalizeLink(it?.buttonLink ?? ""),
  }));

  const categoryCounts = new Map();
  for (const it of normalized) {
    for (const c of it.categories) {
      categoryCounts.set(c, (categoryCounts.get(c) ?? 0) + 1);
    }
  }

  return {
    total: normalized.length,
    categoryCounts: Object.fromEntries([...categoryCounts.entries()].sort((a, b) => b[1] - a[1])),
    items: normalized,
  };
}

function renderMarkdown({ fetchedAt, pageUrl, mainBundleUrl, stats }) {
  const lines = [];
  lines.push("## Google Labs Experiments 全部应用统计");
  lines.push("");
  lines.push(`- **数据来源页面**: \`${pageUrl}\``);
  lines.push(`- **解析的主 bundle**: \`${mainBundleUrl}\``);
  lines.push(`- **抓取时间(UTC)**: \`${fetchedAt}\``);
  lines.push("");
  lines.push(`### 总数`);
  lines.push("");
  lines.push(`- **应用数量**: ${stats.total}`);
  lines.push("");
  lines.push("### 按分类统计");
  lines.push("");
  if (Object.keys(stats.categoryCounts).length === 0) {
    lines.push("- （无分类字段）");
  } else {
    for (const [k, v] of Object.entries(stats.categoryCounts)) {
      lines.push(`- **${k}**: ${v}`);
    }
  }
  lines.push("");
  lines.push("### 全量清单");
  lines.push("");
  lines.push("| # | Title | Categories | CTA | Link |");
  lines.push("|---:|---|---|---|---|");
  for (const it of stats.items) {
    const cats = it.categories.join(", ");
    const safeTitle = String(it.title).replaceAll("|", "\\|");
    const safeCta = String(it.buttonText).replaceAll("|", "\\|");
    const safeLink = String(it.buttonLink).replaceAll("|", "\\|");
    lines.push(`| ${it.index} | ${safeTitle} | ${cats} | ${safeCta} | ${safeLink} |`);
  }
  lines.push("");
  return lines.join("\n");
}

async function main() {
  ensureDir(DOCS_DIR);

  const fetchedAt = nowIso();
  const html = await fetchText(EXPERIMENTS_PAGE_URL);
  const mainBundle = findMainBundleFromHtml(html);
  const mainBundleUrl = `${ORIGIN}/${mainBundle}`;

  const mainJs = await fetchText(mainBundleUrl);
  const { arrExpr } = extractCiArraySource(mainJs);
  const ci = evalCiArray(arrExpr);
  const stats = toStats(ci);

  const jsonOut = {
    fetchedAt,
    pageUrl: EXPERIMENTS_PAGE_URL,
    mainBundleUrl,
    total: stats.total,
    categoryCounts: stats.categoryCounts,
    items: stats.items,
  };

  const jsonPath = path.join(DOCS_DIR, "google_labs_experiments.json");
  fs.writeFileSync(jsonPath, JSON.stringify(jsonOut, null, 2) + "\n", "utf-8");

  const md = renderMarkdown({
    fetchedAt,
    pageUrl: EXPERIMENTS_PAGE_URL,
    mainBundleUrl,
    stats,
  });
  const mdPath = path.join(DOCS_DIR, "GOOGLE_LABS_EXPERIMENTS_STATS.md");
  fs.writeFileSync(mdPath, md + "\n", "utf-8");

  // Console output for quick viewing
  console.log(`total=${stats.total}`);
  console.log(`wrote=${path.relative(ROOT, mdPath)}`);
  console.log(`wrote=${path.relative(ROOT, jsonPath)}`);
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});

