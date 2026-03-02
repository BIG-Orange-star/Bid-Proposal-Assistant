import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderStandaloneHtml } from "../src/renderer.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const root = path.resolve(__dirname, "..");
const srcDir = path.join(root, "src");
const pagesDir = path.join(srcDir, "pages");
const distDir = path.join(root, "dist");
const themePath = path.join(srcDir, "theme.css");
const assetsSrcDir = path.join(srcDir, "assets");
const assetsDistDir = path.join(distDir, "assets");
const editorSrcDir = path.join(srcDir, "editor");
const editorDistDir = path.join(distDir, "editor");
const pagesDistDir = path.join(distDir, "pages");

const byName = (a, b) => a.localeCompare(b, "zh-CN");

const readJson = async (p) => JSON.parse(await fs.readFile(p, "utf8"));

const safeFileName = (name) =>
  name
    .replaceAll(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .replaceAll(/\s+/g, " ")
    .trim();

const copyDir = async (from, to) => {
  const stat = await fs.stat(from).catch(() => null);
  if (!stat || !stat.isDirectory()) return;
  await fs.mkdir(to, { recursive: true });
  const entries = await fs.readdir(from, { withFileTypes: true });
  for (const ent of entries) {
    if (ent.name === ".gitkeep") continue;
    const src = path.join(from, ent.name);
    const dst = path.join(to, ent.name);
    if (ent.isDirectory()) {
      await copyDir(src, dst);
      continue;
    }
    if (ent.isFile()) {
      await fs.copyFile(src, dst);
    }
  }
};

const build = async () => {
  await fs.mkdir(distDir, { recursive: true });
  const cssText = await fs.readFile(themePath, "utf8");
  await fs.writeFile(path.join(distDir, "theme.css"), cssText, "utf8");
  await copyDir(assetsSrcDir, assetsDistDir);
  await copyDir(editorSrcDir, editorDistDir);
  
  // Copy dashboard files
  await fs.copyFile(path.join(srcDir, "dashboard.html"), path.join(distDir, "dashboard.html"));
  await fs.copyFile(path.join(srcDir, "dashboard.css"), path.join(distDir, "dashboard.css"));

  const files = (await fs.readdir(pagesDir))
    .filter((f) => f.endsWith(".json"))
    .sort(byName);

  const items = [];
  const pageJsonIndex = [];
  await fs.mkdir(pagesDistDir, { recursive: true });
  for (const file of files) {
    const jsonPath = path.join(pagesDir, file);
    const page = await readJson(jsonPath);
    const base = safeFileName(path.parse(file).name);
    const outName = `${base}.html`;
    const outPath = path.join(distDir, outName);
    const html = renderStandaloneHtml({ page, cssText });
    await fs.writeFile(outPath, html, "utf8");
    await fs.copyFile(jsonPath, path.join(pagesDistDir, file));
    items.push({
      title: page?.meta?.title ?? base,
      file: outName,
      subtitle: page?.meta?.subtitle ?? "",
    });
    pageJsonIndex.push({
      file,
      label: `${page?.meta?.title ?? base}｜${base}`,
    });
  }
  await fs.writeFile(path.join(pagesDistDir, "index.json"), JSON.stringify(pageJsonIndex, null, 2), "utf8");

  const indexHtml = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>techbid-a4 预览</title>
    <style>
      :root{color-scheme:light}
      body{margin:0;font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",Arial,sans-serif;background:#0b2e57}
      .wrap{max-width:1100px;margin:0 auto;padding:22px 16px 28px}
      h1{margin:0 0 12px;color:#eaf5ff;letter-spacing:.6px;font-weight:900}
      .hint{color:rgba(234,245,255,.78);font-size:13px;margin:0 0 16px}
      .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
      a{display:block;text-decoration:none;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.06));padding:14px 14px 12px;box-shadow:0 10px 28px rgba(0,0,0,.22)}
      a:hover{border-color:rgba(255,255,255,.26);transform:translateY(-1px)}
      .t{color:#fff;font-weight:900;letter-spacing:.3px}
      .s{margin-top:6px;color:rgba(255,255,255,.74);font-size:12px;line-height:1.3;min-height:30px}
      .meta{margin-top:10px;color:rgba(255,255,255,.55);font-size:11px;font-family:ui-monospace,Consolas,monospace}
    </style>
  </head>
  <body>
    <div class="wrap">
      <h1>TechBid 标书助手 (Demo)</h1>
      <p class="hint">当前部署包含示例数据（浙江省全民健身中心项目）。</p>
      <p class="hint" style="margin: 24px 0;">
        <a href="./dashboard.html" style="background: linear-gradient(90deg, #1677ff, #4096ff); color: white; padding: 16px 24px; font-size: 16px; border: none; display: inline-block; margin-right: 12px;">👉 点击进入标书助手 (Dashboard)</a>
        <a href="./editor/editor.html" style="color:#eaf5ff;display:inline-block">进入排版编辑器</a>
      </p>
      <div class="grid">
        ${items
          .map(
            (it) => `
          <a href="./${it.file}">
            <div class="t">${String(it.title).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</div>
            <div class="s">${String(it.subtitle).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</div>
            <div class="meta">${it.file}</div>
          </a>
        `
          )
          .join("")}
      </div>
    </div>
  </body>
</html>`;

  await fs.writeFile(path.join(distDir, "index.html"), indexHtml, "utf8");
  process.stdout.write(`Built ${items.length} pages into ${distDir}\n`);
};

await build();

