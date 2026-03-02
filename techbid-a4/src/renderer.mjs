const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const gridStyle = (grid) => {
  if (!grid) return "";
  const c = Number(grid.col ?? 1);
  const r = Number(grid.row ?? 1);
  const cs = Number(grid.colSpan ?? 1);
  const rs = Number(grid.rowSpan ?? 1);
  return `grid-column:${c} / span ${cs};grid-row:${r} / span ${rs};`;
};

const renderHeader = (meta) => {
  const left = escapeHtml(meta?.leftLabel ?? "工程综述");
  const title = escapeHtml(meta?.projectName ?? meta?.title ?? "");
  const right = escapeHtml(meta?.rightLabel ?? "");
  return `
    <div class="header">
      <div class="header-left">
        <div class="badge"><span class="badge-dot"></span><span>${left}</span></div>
      </div>
      <div class="header-title">${title}</div>
      <div class="header-right">${right ? `<span>${right}</span>` : ""}</div>
    </div>
  `;
};

const renderSectionbar = (meta) => {
  const chapter = meta?.chapter ? `<span class="pill">${escapeHtml(meta.chapter)}</span>` : "";
  const section = meta?.section ? `<span class="pill">${escapeHtml(meta.section)}</span>` : "";
  const subtitle = meta?.subtitle ? `<span>${escapeHtml(meta.subtitle)}</span>` : "";
  return `
    <div class="sectionbar">
      <div class="crumb">${chapter}${section}${subtitle}</div>
    </div>
  `;
};

const renderFooter = (meta) => {
  const company = escapeHtml(meta?.company ?? "XXXXXXXX 公司");
  const tabs = Array.isArray(meta?.tabs) ? meta.tabs : [];
  const tabsHtml = tabs.length
    ? tabs
        .map((t, idx) => {
          const label = escapeHtml(t.label ?? `第${idx + 1}篇`);
          const active = t.active ? " active" : "";
          return `<div class="tab${active}">${label}</div>`;
        })
        .join("")
    : "";
  const pageNo = meta?.pageNo != null ? Number(meta.pageNo) : null;
  const pageTotal = meta?.pageTotal != null ? Number(meta.pageTotal) : null;
  const pageHtml =
    pageNo && pageTotal
      ? `<span class="box">${pageNo}</span><span>共 ${pageTotal} 页</span>`
      : pageNo
        ? `<span class="box">${pageNo}</span>`
        : "";
  return `
    <div class="footer">
      <div class="company">${company}</div>
      <div class="tabs">${tabsHtml}</div>
      <div class="pagenum">${pageHtml}</div>
    </div>
  `;
};

const renderInfoTable = (m) => {
  const title = escapeHtml(m.title ?? "项目基本情况");
  const rows = Array.isArray(m.rows) ? m.rows : [];
  const body = rows
    .map((row) => {
      const k = escapeHtml(row.key ?? "");
      const v = String(row.value ?? "");
      const html = escapeHtml(v).replaceAll(/\*\*(.*?)\*\*/g, '<span class="em">$1</span>');
      return `<tr><td class="k">${k}</td><td>${html}</td></tr>`;
    })
    .join("");
  return `
    <div class="card" style="${gridStyle(m.grid)}">
      <div class="card-head">${title}</div>
      <div class="card-body">
        <table class="kv">${body}</table>
      </div>
    </div>
  `;
};

const renderKpiTable = (m) => {
  const title = escapeHtml(m.title ?? "主要经济技术指标");
  const cols = Array.isArray(m.columns) ? m.columns : [{ key: "name", title: "指标" }, { key: "value", title: "数值" }];
  const rows = Array.isArray(m.rows) ? m.rows : [];
  const thead = `<tr>${cols.map((c) => `<th>${escapeHtml(c.title ?? "")}</th>`).join("")}</tr>`;
  const tbody = rows
    .map((r) => {
      const tds = cols
        .map((c) => {
          const val = r?.[c.key] ?? "";
          const cls = c.key === "value" || c.align === "right" ? ' class="val"' : "";
          return `<td${cls}>${escapeHtml(val)}</td>`;
        })
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");
  return `
    <div class="card" style="${gridStyle(m.grid)}">
      <div class="card-head">${title}</div>
      <div class="card-body">
        <table class="kpi">
          <thead>${thead}</thead>
          <tbody>${tbody}</tbody>
        </table>
      </div>
    </div>
  `;
};

const renderImageCard = (m) => {
  const caption = escapeHtml(m.caption ?? "");
  const src = m.src ? escapeHtml(m.src) : "";
  const fit = escapeHtml(m.fit ?? "cover");
  const placeholder = m.placeholderText ? escapeHtml(m.placeholderText) : "图片占位";
  return `
    <div class="imgcard" style="${gridStyle(m.grid)}">
      <div class="img">
        ${
          src
            ? `<img src="${src}" alt="${caption}" style="object-fit:${fit};" />`
            : `<div style="font-family:var(--font-mono);opacity:.55">${placeholder}</div>`
        }
      </div>
      ${caption ? `<div class="cap"><span class="tri"></span><span>${caption}</span></div>` : ""}
    </div>
  `;
};

const renderToc = (m) => {
  const title = escapeHtml(m.title ?? "目录");
  const items = Array.isArray(m.items) ? m.items : [];
  const list = items
    .map((it) => {
      const name = escapeHtml(it.name ?? "");
      const page = escapeHtml(it.page ?? "");
      return `<li class="toc-item"><span class="name">${name}</span><span class="dots"></span><span class="page">${page}</span></li>`;
    })
    .join("");
  return `
    <div class="card" style="${gridStyle(m.grid)}">
      <div class="card-body toc">
        <h1 class="toc-title">${title}</h1>
        <ol class="toc-list">${list}</ol>
      </div>
    </div>
  `;
};

const renderCalloutStack = (m) => {
  const title = escapeHtml(m.title ?? "说明");
  const items = Array.isArray(m.items) ? m.items : [];
  const stack = items
    .map((it, idx) => {
      const t = escapeHtml(it.title ?? `说明 ${idx + 1}`);
      const b = escapeHtml(it.body ?? "");
      const tone = escapeHtml(it.tone ?? "ice");
      return `<div class="callout" data-tone="${tone}"><div class="t">${t}</div><div class="b">${b}</div></div>`;
    })
    .join("");
  return `
    <div class="card" style="${gridStyle(m.grid)}">
      <div class="card-head">${title}</div>
      <div class="card-body">
        <div class="callout-stack">${stack}</div>
      </div>
    </div>
  `;
};

const renderNoteList = (m) => {
  const title = escapeHtml(m.title ?? "要点");
  const items = Array.isArray(m.items) ? m.items : [];
  const list = items
    .map((it, idx) => {
      const n = escapeHtml(it.no ?? idx + 1);
      const tx = escapeHtml(it.text ?? "");
      return `<div class="note"><div class="n">${n}</div><div class="tx">${tx}</div></div>`;
    })
    .join("");
  return `
    <div class="card" style="${gridStyle(m.grid)}">
      <div class="card-head">${title}</div>
      <div class="card-body">
        <div class="note-list">${list}</div>
      </div>
    </div>
  `;
};

const renderHeading = (m) => {
  const level = Number(m.level ?? 1);
  const label = escapeHtml(m.label ?? (level === 1 ? "第一章" : ""));
  const text = escapeHtml(m.text ?? "分级标题");
  return `<div class="heading" data-level="${Number.isFinite(level) ? level : 1}" style="${gridStyle(m.grid)}"><span class="k">${label}</span><span class="t">${text}</span></div>`;
};

const renderTextBlock = (m) => {
  const text = escapeHtml(m.text ?? "文本内容");
  return `<div class="textblock" style="${gridStyle(m.grid)}"><p class="p">${text}</p></div>`;
};

const renderSimpleTable = (m) => {
  const title = escapeHtml(m.title ?? "表格");
  const cols = Math.max(1, Number(m.cols ?? 3));
  const rows = Math.max(1, Number(m.rows ?? 5));
  const data = Array.isArray(m.data) ? m.data : [];
  const header = Array.isArray(m.header) ? m.header : Array.from({ length: cols }, (_, i) => `列${i + 1}`);
  const headHtml = `<tr>${header.slice(0, cols).map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr>`;
  const bodyHtml = Array.from({ length: rows }, (_, r) => {
    const row = Array.isArray(data[r]) ? data[r] : [];
    const tds = Array.from({ length: cols }, (_, c) => `<td>${escapeHtml(row[c] ?? "")}</td>`).join("");
    return `<tr>${tds}</tr>`;
  }).join("");
  return `
    <div class="simpletable" style="${gridStyle(m.grid)}">
      <div class="th">${title}</div>
      <div style="flex:1;min-height:0;overflow:hidden">
        <table>
          <thead>${headHtml}</thead>
          <tbody>${bodyHtml}</tbody>
        </table>
      </div>
    </div>
  `;
};

const renderUnknown = (m) => {
  const t = escapeHtml(m.type ?? "unknown");
  return `
    <div class="card" style="${gridStyle(m.grid)}">
      <div class="card-head">未支持模块</div>
      <div class="card-body" style="font-family:var(--font-mono);opacity:.75">type: ${t}</div>
    </div>
  `;
};

const renderModule = (m) => {
  switch (m?.type) {
    case "infoTable":
      return renderInfoTable(m);
    case "kpiTable":
      return renderKpiTable(m);
    case "imageCard":
      return renderImageCard(m);
    case "toc":
      return renderToc(m);
    case "calloutStack":
      return renderCalloutStack(m);
    case "noteList":
      return renderNoteList(m);
    case "heading":
      return renderHeading(m);
    case "textBlock":
      return renderTextBlock(m);
    case "simpleTable":
      return renderSimpleTable(m);
    default:
      return renderUnknown(m);
  }
};

export const renderPageBody = (page) => {
  const meta = page?.meta ?? {};
  const modules = Array.isArray(page?.modules) ? page.modules : [];
  const content = modules.map(renderModule).join("");
  return `
    <div class="print-stage">
      <div class="page">
        <div class="frame">
          ${renderHeader(meta)}
          ${renderSectionbar(meta)}
          <div class="content">
            <div class="grid">
              ${content}
            </div>
          </div>
          ${renderFooter(meta)}
        </div>
      </div>
    </div>
  `;
};

export const renderStandaloneHtml = ({ page, cssText }) => {
  const title = escapeHtml(page?.meta?.title ?? page?.meta?.projectName ?? "A4 页面");
  const body = renderPageBody(page);
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <style>${cssText ?? ""}</style>
  </head>
  <body>${body}</body>
</html>`;
};

