# www-l5

Astro 静态迁移工作副本（L5）。

## 状态

- 2026-12-12 起草，**未上线、未替换 `www`**。
- 目标：构建时生成 HTML、React 岛屿、自托管依赖、0 月费。
- 不碰 `lao`、`work/tunnel`、Cloudflare 隧道。

## 本地构建

```powershell
$env:npm_config_cache='H:\Website_bak\npm-cache'
$env:TEMP='G:\OpenMythosData\Websites\www-l5\.tmp'
$env:TMP=$env:TEMP
npm ci
npm run build
```

产物在 `dist/`。

## 结构

- `src/pages/index.astro`：中文首页
- `src/pages/en/index.astro`：英文首页
- `src/pages/books/[slug].astro`：中文书目页（老、庄、考、问1）
- `src/pages/en/books/[slug].astro`：英文书目页
- `src/pages/404.astro`：404
- `src/app.jsx`：现有应用，Astro React 岛屿
- `src/components.jsx`：现有组件
- `src/data.jsx`：首页数据解码（生成物）
- `src/playlist-home.js`：首页播放码（生成物，不手改）
- `src/playlist-pieces.js`：老庄/考证/问道篇目码（生成物，不手改）
- `src/data-pieces.js`：按需加载篇目的解码代码
- `public/fonts/`：自托管 Noto Serif SC/TC、Source Serif 4（OFL）
- `public/seal_glyphs.js`、`public/seal_laozi.js`：篆书字形，按需；`seal_laozi.js` 自行初始化 `SEAL_GLYPHS/SEAL_VIEW`，不依赖首页先加载 `seal_glyphs.js`
- `public/projects.json`：书架清单
- `public/robots.txt`、`sitemap.xml`、`favicon.png`
- `public/LICENSES.md`：第三方许可证
- `QUALITY.md`：本地 Lighthouse/axe 结果；`lighthouse.json` 为原始报告

## 质量快照

- Lighthouse 本地：Performance 100 / Accessibility 100 / Best Practices 100 / SEO 100
- FCP 0.9s、LCP 0.9s、TBT 0ms、CLS 0
- axe：`/`、`/en/`、`/books/lao/` 均 0 violations
- 静态首屏先出，React 岛屿 `client:idle`；篆书和 422KB 篇目数据按需加载
- 本地 Python 静态服务器无 gzip；生产 GitHub Pages 不应更差

## 边界

- 不改 `G:\OpenMythosData\Websites\www`（线上）。
- 不提交、不部署；预览通过后再决定。
- 字体授权按 John 定“非商用，暂不处理”。
