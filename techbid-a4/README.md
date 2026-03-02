# techbid-a4（A4 横版固定尺寸 HTML 模板）

目标：把技术标模板页面拆成“可复用组件 + JSON 数据”，批量生成 **A4 横版** `.html`，用于浏览器打印导出 PDF。

## 目录结构

- `src/theme.css`：A4 横版页面基础样式（含 `@page size: A4 landscape`）
- `src/renderer.mjs`：JSON → HTML 的渲染器
- `src/pages/*.json`：页面数据样例
- `tools/build-pages.mjs`：批量生成 `dist/*.html` 与 `dist/index.html`
- `tools/dev-server.mjs`：本地预览服务

## 运行

在仓库根目录：

```bash
npm run techbid:build
npm run techbid:serve
```

打开：

```
http://127.0.0.1:5178/
```

## 放置图片

当前样例页面使用占位文案。你可以把图片放到：

`techbid-a4/src/assets/`

构建时会自动复制到 `techbid-a4/dist/assets/`。

然后在 `src/pages/*.json` 里把模块的 `src` 设置为相对路径，例如：

```json
{ "type": "imageCard", "src": "./assets/aerial.jpg" }
```

若要输出的 HTML 完全自包含（单文件不依赖外部图片），建议在构建阶段把图片转 Base64 再写入 `src`（下一步可扩展）。

