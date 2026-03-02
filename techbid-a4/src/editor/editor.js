const uid = () => Math.random().toString(16).slice(2) + Date.now().toString(16);

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const gridFromPoint = (gridEl, clientX, clientY) => {
  const rect = gridEl.getBoundingClientRect();
  const x = clamp(clientX - rect.left, 0, rect.width - 1);
  const y = clamp(clientY - rect.top, 0, rect.height - 1);
  const cw = rect.width / 24;
  const rh = rect.height / 18;
  const col = Math.floor(x / cw) + 1;
  const row = Math.floor(y / rh) + 1;
  return { col, row };
};

const normalizeGrid = (g) => {
  const col = clamp(Number(g.col ?? 1), 1, 24);
  const row = clamp(Number(g.row ?? 1), 1, 18);
  const colSpan = clamp(Number(g.colSpan ?? 1), 1, 24);
  const rowSpan = clamp(Number(g.rowSpan ?? 1), 1, 18);
  return { col, row, colSpan, rowSpan };
};

const gridStyle = (g) => {
  const gg = normalizeGrid(g);
  return `grid-column:${gg.col} / span ${gg.colSpan};grid-row:${gg.row} / span ${gg.rowSpan};`;
};

const defaultsByType = {
  heading: { colSpan: 12, rowSpan: 2, level: 2, label: "第一节", text: "分级标题" },
  textBlock: { colSpan: 10, rowSpan: 4, text: "请输入正文内容…" },
  imageCard: { colSpan: 10, rowSpan: 6, caption: "图片说明", src: "" },
  simpleTable: { colSpan: 12, rowSpan: 6, title: "表格", cols: 3, rows: 5, header: ["列1", "列2", "列3"], data: [] },
};

const toolList = [
  { type: "heading", name: "分级标题", meta: "heading" },
  { type: "textBlock", name: "文本框", meta: "textBlock" },
  { type: "imageCard", name: "图片框", meta: "imageCard" },
  { type: "simpleTable", name: "表格", meta: "simpleTable" },
];

const blankPage = () => ({
  meta: {
    title: "编辑页",
    leftLabel: "工程综述",
    projectName: "项目名称（可改）",
    chapter: "第一章",
    section: "第一节",
    subtitle: "章节标题 / 子标题",
    company: "XXXXXXXX 公司",
    tabs: [{ label: "第一篇", active: true }, { label: "第二篇" }, { label: "第三篇" }],
    pageNo: 1,
    pageTotal: 1,
  },
  modules: [],
});

let state = {
  page: blankPage(),
  selectedId: null,
  cssText: "",
};

const els = {
  palette: document.getElementById("palette"),
  pageRoot: document.getElementById("pageRoot"),
  shell: document.getElementById("shell"),
  pageSelect: document.getElementById("pageSelect"),
  inspector: document.getElementById("inspector"),
  selMeta: document.getElementById("selMeta"),
  zoom: document.getElementById("zoom"),
  btnExportJson: document.getElementById("btnExportJson"),
  btnExportHtml: document.getElementById("btnExportHtml"),
  importJson: document.getElementById("importJson"),
  btnClear: document.getElementById("btnClear"),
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
  const tabsHtml = tabs
    .map((t, idx) => {
      const label = escapeHtml(t.label ?? `第${idx + 1}篇`);
      const active = t.active ? " active" : "";
      return `<div class="tab${active}">${label}</div>`;
    })
    .join("");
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

const moduleTitle = (m) => {
  if (m.type === "heading") return "分级标题";
  if (m.type === "textBlock") return "文本框";
  if (m.type === "imageCard") return "图片框";
  if (m.type === "simpleTable") return "表格";
  return m.type;
};

const renderModuleInner = (m) => {
  if (m.type === "heading") {
    const level = Number(m.level ?? 1);
    const label = escapeHtml(m.label ?? "");
    const text = escapeHtml(m.text ?? "");
    return `<div class="heading" data-level="${Number.isFinite(level) ? level : 1}"><span class="k">${label}</span><span class="t">${text}</span></div>`;
  }
  if (m.type === "textBlock") {
    const text = escapeHtml(m.text ?? "");
    return `<div class="textblock"><p class="p">${text}</p></div>`;
  }
  if (m.type === "imageCard") {
    const caption = escapeHtml(m.caption ?? "");
    const src = m.src ? escapeHtml(m.src) : "";
    const fit = escapeHtml(m.fit ?? "cover");
    return `
      <div class="imgcard">
        <div class="img">${src ? `<img src="${src}" alt="${caption}" style="object-fit:${fit};" />` : `<div style="font-family:var(--font-mono);opacity:.55">拖入图片或填写src</div>`}</div>
        ${caption ? `<div class="cap"><span class="tri"></span><span>${caption}</span></div>` : ""}
      </div>
    `;
  }
  if (m.type === "simpleTable") {
    const title = escapeHtml(m.title ?? "表格");
    const cols = Math.max(1, Number(m.cols ?? 3));
    const rows = Math.max(1, Number(m.rows ?? 5));
    const header = Array.isArray(m.header) ? m.header : [];
    const data = Array.isArray(m.data) ? m.data : [];
    const thead = `<tr>${Array.from({ length: cols }, (_, i) => `<th contenteditable="true" data-h="${i}">${escapeHtml(header[i] ?? `列${i + 1}`)}</th>`).join("")}</tr>`;
    const tbody = Array.from({ length: rows }, (_, r) => {
      const row = Array.isArray(data[r]) ? data[r] : [];
      return `<tr>${Array.from({ length: cols }, (_, c) => `<td contenteditable="true" data-r="${r}" data-c="${c}">${escapeHtml(row[c] ?? "")}</td>`).join("")}</tr>`;
    }).join("");
    return `
      <div class="simpletable">
        <div class="th">${title}</div>
        <div style="flex:1;min-height:0;overflow:hidden">
          <table>
            <thead>${thead}</thead>
            <tbody>${tbody}</tbody>
          </table>
        </div>
      </div>
    `;
  }
  return `<div class="card"><div class="card-head">未支持模块</div><div class="card-body" style="font-family:var(--font-mono);opacity:.75">${escapeHtml(m.type)}</div></div>`;
};

const renderPage = () => {
  const meta = state.page.meta ?? {};
  const mods = Array.isArray(state.page.modules) ? state.page.modules : [];
  const content = mods
    .map((m) => {
      const g = normalizeGrid(m.grid ?? {});
      const sel = m.id === state.selectedId ? " sel" : "";
      return `
        <div class="widget${sel}" data-id="${escapeHtml(m.id)}" style="${gridStyle(g)}">
          <div class="dragbar" data-drag="${escapeHtml(m.id)}">
            <div class="l">${escapeHtml(moduleTitle(m))}</div>
            <div class="r">
              <button class="iconbtn" data-del="${escapeHtml(m.id)}" title="删除">×</button>
            </div>
          </div>
          ${renderModuleInner(m)}
        </div>
      `;
    })
    .join("");

  els.pageRoot.innerHTML = `
    <div class="frame">
      ${renderHeader(meta)}
      ${renderSectionbar(meta)}
      <div class="content">
        <div class="grid" id="grid">${content}</div>
      </div>
      ${renderFooter(meta)}
    </div>
  `;

  const gridEl = els.pageRoot.querySelector("#grid");
  wireCanvas(gridEl);
};

const renderInspector = () => {
  const id = state.selectedId;
  const m = (state.page.modules ?? []).find((x) => x.id === id);
  if (!m) {
    els.selMeta.textContent = "未选择";
    els.inspector.innerHTML = "点击画布中的模块进行编辑；拖拽模块顶部条可移动位置。";
    return;
  }

  els.selMeta.textContent = `${moduleTitle(m)} / ${m.id.slice(0, 6)}`;
  const g = normalizeGrid(m.grid ?? {});
  const common = `
    <label>栅格位置（col / row / colSpan / rowSpan）</label>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
      <input data-bind="grid.col" value="${g.col}" />
      <input data-bind="grid.row" value="${g.row}" />
      <input data-bind="grid.colSpan" value="${g.colSpan}" />
      <input data-bind="grid.rowSpan" value="${g.rowSpan}" />
    </div>
  `;

  let body = "";
  if (m.type === "heading") {
    body = `
      <label>级别（1-4）</label>
      <input data-bind="level" value="${escapeHtml(m.level ?? 2)}" />
      <label>左侧标签</label>
      <input data-bind="label" value="${escapeHtml(m.label ?? "")}" />
      <label>标题文本</label>
      <input data-bind="text" value="${escapeHtml(m.text ?? "")}" />
    `;
  } else if (m.type === "textBlock") {
    body = `
      <label>文本内容</label>
      <textarea data-bind="text">${escapeHtml(m.text ?? "")}</textarea>
    `;
  } else if (m.type === "imageCard") {
    body = `
      <label>图片 src（相对路径，如 ./assets/aerial.jpg）</label>
      <input data-bind="src" value="${escapeHtml(m.src ?? "")}" />
      <label>图片说明</label>
      <input data-bind="caption" value="${escapeHtml(m.caption ?? "")}" />
      <label>填充方式（cover/contain）</label>
      <input data-bind="fit" value="${escapeHtml(m.fit ?? "cover")}" />
    `;
  } else if (m.type === "simpleTable") {
    body = `
      <label>表格标题</label>
      <input data-bind="title" value="${escapeHtml(m.title ?? "")}" />
      <label>列数 / 行数</label>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">
        <input data-bind="cols" value="${escapeHtml(m.cols ?? 3)}" />
        <input data-bind="rows" value="${escapeHtml(m.rows ?? 5)}" />
      </div>
      <div class="hint" style="margin-top:8px">可直接在表格单元格内编辑内容；离开单元格会自动写入JSON。</div>
    `;
  }

  els.inspector.innerHTML = `${common}${body}`;

  const onBind = (el) => {
    const key = el.getAttribute("data-bind");
    if (!key) return;
    const set = () => {
      const value = el.tagName === "TEXTAREA" ? el.value : el.value;
      const target = (state.page.modules ?? []).find((x) => x.id === id);
      if (!target) return;
      if (key.startsWith("grid.")) {
        const k = key.split(".")[1];
        target.grid = target.grid ?? {};
        target.grid[k] = Number(value);
      } else if (key === "cols" || key === "rows" || key === "level") {
        target[key] = Number(value);
      } else {
        target[key] = value;
      }
      renderPage();
      renderInspector();
    };
    el.addEventListener("input", set);
    el.addEventListener("change", set);
  };

  els.inspector.querySelectorAll("[data-bind]").forEach(onBind);
};

const selectModule = (id) => {
  state.selectedId = id;
  renderPage();
  renderInspector();
};

const deleteModule = (id) => {
  state.page.modules = (state.page.modules ?? []).filter((m) => m.id !== id);
  if (state.selectedId === id) state.selectedId = null;
  renderPage();
  renderInspector();
};

let dragState = null;

const wireCanvas = (gridEl) => {
  gridEl.addEventListener("click", (e) => {
    const w = e.target.closest(".widget");
    if (!w) {
      state.selectedId = null;
      renderPage();
      renderInspector();
      return;
    }
    const id = w.getAttribute("data-id");
    if (id) selectModule(id);
  });

  gridEl.querySelectorAll("[data-del]").forEach((b) => {
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = b.getAttribute("data-del");
      if (id) deleteModule(id);
    });
  });

  gridEl.querySelectorAll("[data-drag]").forEach((bar) => {
    bar.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = bar.getAttribute("data-drag");
      if (!id) return;
      const mod = (state.page.modules ?? []).find((x) => x.id === id);
      if (!mod) return;
      selectModule(id);
      dragState = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        startGrid: normalizeGrid(mod.grid ?? {}),
      };
      bar.setPointerCapture(e.pointerId);
    });

    bar.addEventListener("pointermove", (e) => {
      if (!dragState) return;
      const id = dragState.id;
      const mod = (state.page.modules ?? []).find((x) => x.id === id);
      if (!mod) return;
      const { col, row } = gridFromPoint(gridEl, e.clientX, e.clientY);
      mod.grid = mod.grid ?? {};
      mod.grid.col = col;
      mod.grid.row = row;
      renderPage();
      renderInspector();
    });

    bar.addEventListener("pointerup", () => {
      dragState = null;
    });
  });

  gridEl.addEventListener("dragover", (e) => {
    e.preventDefault();
  });

  gridEl.addEventListener("drop", (e) => {
    e.preventDefault();
    const type = e.dataTransfer?.getData("text/x-techbid-type");
    if (!type) return;
    const { col, row } = gridFromPoint(gridEl, e.clientX, e.clientY);
    const base = defaultsByType[type] ?? { colSpan: 8, rowSpan: 4 };
    const mod = {
      id: uid(),
      type,
      grid: { col, row, colSpan: base.colSpan, rowSpan: base.rowSpan },
      ...JSON.parse(JSON.stringify(base)),
    };
    delete mod.colSpan;
    delete mod.rowSpan;
    state.page.modules = [...(state.page.modules ?? []), mod];
    state.selectedId = mod.id;
    renderPage();
    renderInspector();
  });

  gridEl.querySelectorAll(".simpletable td[contenteditable], .simpletable th[contenteditable]").forEach((cell) => {
    cell.addEventListener("blur", () => {
      const w = cell.closest(".widget");
      const id = w?.getAttribute("data-id");
      if (!id) return;
      const mod = (state.page.modules ?? []).find((x) => x.id === id);
      if (!mod || mod.type !== "simpleTable") return;
      const cols = Math.max(1, Number(mod.cols ?? 3));
      const rows = Math.max(1, Number(mod.rows ?? 5));
      const header = Array.isArray(mod.header) ? mod.header : [];
      const data = Array.isArray(mod.data) ? mod.data : [];
      if (cell.tagName === "TH") {
        const i = Number(cell.getAttribute("data-h"));
        const next = header.slice(0, cols);
        while (next.length < cols) next.push("");
        next[i] = cell.textContent ?? "";
        mod.header = next;
      } else {
        const r = Number(cell.getAttribute("data-r"));
        const c = Number(cell.getAttribute("data-c"));
        const next = Array.from({ length: rows }, (_, rr) => {
          const row = Array.isArray(data[rr]) ? data[rr].slice(0, cols) : Array(cols).fill("");
          while (row.length < cols) row.push("");
          return row;
        });
        next[r][c] = cell.textContent ?? "";
        mod.data = next;
      }
    });
  });
};

const setupPalette = () => {
  els.palette.innerHTML = toolList
    .map((t) => `<div class="tool" draggable="true" data-type="${escapeHtml(t.type)}"><div class="name">${escapeHtml(t.name)}</div><div class="meta">${escapeHtml(t.meta)}</div></div>`)
    .join("");

  els.palette.querySelectorAll(".tool").forEach((el) => {
    el.addEventListener("dragstart", (e) => {
      const type = el.getAttribute("data-type");
      if (!type || !e.dataTransfer) return;
      e.dataTransfer.setData("text/x-techbid-type", type);
      e.dataTransfer.effectAllowed = "copy";
    });
  });
};

const downloadText = (fileName, text, mime) => {
  const blob = new Blob([text], { type: mime ?? "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const renderStandaloneHtml = (page, cssText) => {
  const title = escapeHtml(page?.meta?.title ?? page?.meta?.projectName ?? "A4 页面");
  const meta = page?.meta ?? {};
  const mods = Array.isArray(page?.modules) ? page.modules : [];
  const content = mods
    .map((m) => {
      const g = normalizeGrid(m.grid ?? {});
      if (m.type === "heading") {
        const level = Number(m.level ?? 1);
        const label = escapeHtml(m.label ?? "");
        const text = escapeHtml(m.text ?? "");
        return `<div class="heading" data-level="${Number.isFinite(level) ? level : 1}" style="${gridStyle(g)}"><span class="k">${label}</span><span class="t">${text}</span></div>`;
      }
      if (m.type === "textBlock") {
        const text = escapeHtml(m.text ?? "");
        return `<div class="textblock" style="${gridStyle(g)}"><p class="p">${text}</p></div>`;
      }
      if (m.type === "imageCard") {
        const caption = escapeHtml(m.caption ?? "");
        const src = m.src ? escapeHtml(m.src) : "";
        const fit = escapeHtml(m.fit ?? "cover");
        const placeholder = escapeHtml(m.placeholderText ?? "图片占位");
        return `
          <div class="imgcard" style="${gridStyle(g)}">
            <div class="img">${src ? `<img src="${src}" alt="${caption}" style="object-fit:${fit};" />` : `<div style="font-family:var(--font-mono);opacity:.55">${placeholder}</div>`}</div>
            ${caption ? `<div class="cap"><span class="tri"></span><span>${caption}</span></div>` : ""}
          </div>
        `;
      }
      if (m.type === "simpleTable") {
        const title = escapeHtml(m.title ?? "表格");
        const cols = Math.max(1, Number(m.cols ?? 3));
        const rows = Math.max(1, Number(m.rows ?? 5));
        const header = Array.isArray(m.header) ? m.header : [];
        const data = Array.isArray(m.data) ? m.data : [];
        const headHtml = `<tr>${Array.from({ length: cols }, (_, i) => `<th>${escapeHtml(header[i] ?? `列${i + 1}`)}</th>`).join("")}</tr>`;
        const bodyHtml = Array.from({ length: rows }, (_, r) => {
          const row = Array.isArray(data[r]) ? data[r] : [];
          return `<tr>${Array.from({ length: cols }, (_, c) => `<td>${escapeHtml(row[c] ?? "")}</td>`).join("")}</tr>`;
        }).join("");
        return `
          <div class="simpletable" style="${gridStyle(g)}">
            <div class="th">${title}</div>
            <div style="flex:1;min-height:0;overflow:hidden">
              <table>
                <thead>${headHtml}</thead>
                <tbody>${bodyHtml}</tbody>
              </table>
            </div>
          </div>
        `;
      }
      return `<div class="card" style="${gridStyle(g)}"><div class="card-head">未支持模块</div><div class="card-body" style="font-family:var(--font-mono);opacity:.75">${escapeHtml(m.type)}</div></div>`;
    })
    .join("");

  const body = `
    <div class="print-stage">
      <div class="page">
        <div class="frame">
          ${renderHeader(meta)}
          ${renderSectionbar(meta)}
          <div class="content">
            <div class="grid">${content}</div>
          </div>
          ${renderFooter(meta)}
        </div>
      </div>
    </div>
  `;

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

const loadPagesIndex = async () => {
  const res = await fetch("./pages/index.json", { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return [];
  const json = await res.json().catch(() => []);
  return Array.isArray(json) ? json : [];
};

const loadPageJson = async (file) => {
  const res = await fetch(`./pages/${encodeURIComponent(file)}`, { cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return null;
  return await res.json().catch(() => null);
};

const setupPages = async () => {
  const idx = await loadPagesIndex();
  els.pageSelect.innerHTML = `<option value="">新建空白页</option>${idx.map((it) => `<option value="${escapeHtml(it.file)}">${escapeHtml(it.label ?? it.file)}</option>`).join("")}`;
  els.pageSelect.addEventListener("change", async () => {
    const v = els.pageSelect.value;
    if (!v) {
      state.page = blankPage();
      state.selectedId = null;
      renderPage();
      renderInspector();
      return;
    }
    const page = await loadPageJson(v);
    if (!page) return;
    page.modules = (page.modules ?? []).map((m) => ({ id: m.id ?? uid(), ...m }));
    state.page = page;
    state.selectedId = null;
    renderPage();
    renderInspector();
  });
};

const setupZoom = () => {
  const apply = () => {
    const v = Number(els.zoom.value ?? 92);
    els.shell.style.transform = `scale(${v / 100})`;
  };
  els.zoom.addEventListener("input", apply);
  apply();
};

const setupExports = () => {
  els.btnExportJson.addEventListener("click", () => {
    downloadText("page.json", JSON.stringify(state.page, null, 2), "application/json;charset=utf-8");
  });
  els.btnExportHtml.addEventListener("click", () => {
    const html = renderStandaloneHtml(state.page, state.cssText);
    downloadText("page.html", html, "text/html;charset=utf-8");
  });
  els.importJson.addEventListener("change", async () => {
    const f = els.importJson.files?.[0];
    if (!f) return;
    const text = await f.text();
    const json = JSON.parse(text);
    json.modules = (json.modules ?? []).map((m) => ({ id: m.id ?? uid(), ...m }));
    state.page = json;
    state.selectedId = null;
    els.pageSelect.value = "";
    renderPage();
    renderInspector();
    els.importJson.value = "";
  });
  els.btnClear.addEventListener("click", () => {
    state.page.modules = [];
    state.selectedId = null;
    renderPage();
    renderInspector();
  });
};

const boot = async () => {
  const cssRes = await fetch("../theme.css", { cache: "no-store" }).catch(() => null);
  state.cssText = cssRes && cssRes.ok ? await cssRes.text() : "";
  setupPalette();
  await setupPages();
  setupZoom();
  setupExports();
  state.page.modules = (state.page.modules ?? []).map((m) => ({ id: m.id ?? uid(), ...m }));
  renderPage();
  renderInspector();
};

boot();

