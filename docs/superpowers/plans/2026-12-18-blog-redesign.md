# 个人博客重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把现有 Jekyll 个人博客整体重写为 Astro + Vue islands + Three.js 的静态站，Apple HIG 视觉基线 + 全站贯穿 3D，3 个个人项目真实截图展示、公司项目行业脱敏，托管 Cloudflare Pages。

**Architecture:** 单一长生命周期 WebGL renderer 挂在 BaseLayout 的持久 canvas 上（`transition:persist`），Astro View Transition 换页时只切换 scene 状态与相机位姿；内容与元数据走 Astro content collections，页面静态输出，交互部件作为 Vue island 按需 hydrate。

**Tech Stack:** Astro 5（静态输出）、Vue 3.5、`@astrojs/vue`、Three.js（原生）、TypeScript、Pagefind（静态搜索）、`@astrojs/sitemap`、node:test（验证脚本）

**Spec:** `docs/superpowers/specs/2026-12-18-blog-redesign-design.md`

## Global Constraints

- 所有文字在亮 / 暗两套配色下对比度 ≥ 4.5:1；`--label-2` 与 `--placeholder` 为半透明，须先按 `a×fg+(1−a)×bg` 混合再计算
- 光暗**跟随系统**（`prefers-color-scheme`），不提供站内切换控件
- Liquid Glass（`backdrop-filter: blur(20-40px) saturate(1.4)`）**仅**用于顶部导航 / 底部 tab bar；正文、卡片、列表禁止使用
- 断点 900px：< 900px 底部 tab bar、触控目标 ≥ 44×44；≥ 900px 顶部导航、触控目标 ≥ 28×28；按视口宽度切换，不按设备判断
- 动效 0.3–0.4 s，`cubic-bezier(0.32, 0.72, 0, 1)`；`prefers-reduced-motion` 下无插值、静态背景
- `prefers-reduced-transparency` → 不透明回退；`prefers-contrast: more` → 强化填充与边框
- **禁写具体专名**：中原油田、昆明长水机场、湖南师大 / 一师范、莆田八方码头、焦煤集团、威胜、旺远、泉涌、德扬；通用行业词（机场 / 学校 / 码头 / 油田 / 港口 / 能源）可作类别标签
- 禁写内部系统代号（WonHES / MDM / hndshf / jmgd / ptbfmt）、IP、内网域名、GitLab / SSH 地址、jdbc 串、账号密码
- 公司项目**不得有 `cover` / `images` 字段**且在 `public/images/company/` 下无文件
- 除用户明确授权外**不执行 git commit / push**；改动留在工作区
- 不加载外部字体 / 图标 CDN；图标用内联 SVG 或本地资源；字体用系统栈

## Review Focus

- **半透明文字对比度**：`--label-2` / `--placeholder` 叠在 `--bg-cell` / `--bg-grouped` 上易低于 4.5:1 → Task 2 的 contrast 测试逐一算比值
- **敏感专名泄漏**：写项目文案时容易顺手写出客户名 → Task 3 的 sanitize 测试扫描 `src/` 全部文本
- **公司项目混入截图**：把公司项目当个人项目配图 → Task 3 的公司项目 schema 禁止 image 字段 + 测试检查 `public/images/company/` 无文件
- **canvas 被 View Transition 销毁**：persist 指令写错会导致每页重建 context → Task 5 源码断言 + Task 12 浏览器实测单 canvas
- **reduced-motion 下 3D 仍跑动画**：只改 CSS 不改 JS 会继续渲染 → Task 5 的 tier 测试验证 reduced motion 返回 `staticFallback: true`

---

### Task 1: 项目脚手架与构建基线

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.gitignore`, `src/pages/index.astro`（最小占位）, `src/env.d.ts`
- Modify: 无

**Interfaces:**
- Produces: `npm run dev` / `npm run build` / `npm run preview` / `npm run test` 四个脚本；`astro.config.mjs` 集成 `vue()` 与 `sitemap()`

- [ ] **Step 1: 写 package.json 与配置**

依赖下限：astro `^5.0.0`、@astrojs/vue `^5.0.0`、@astrojs/sitemap `^3.0.0`、vue `^3.5.0`、three `^0.170.0`、pagefind `^1.0.0`、typescript `^5.6.0`、`@types/three`、`@astrojs/check`（供 `astro check` 使用）。scripts：`dev` / `build`（`astro build && pagefind --site dist`）/ `preview` / `test`（`node --test tests/*.test.mjs`）/ `check`（`astro check`）。`astro.config.mjs` 中 `integrations: [vue(), sitemap()]`，`output: 'static'`。

- [ ] **Step 2: 安装依赖**

Run: `npm install`
Expected: 无 error；生成 `package-lock.json`

- [ ] **Step 3: 建最小首页并验证构建**

`src/pages/index.astro` 只放一个 `<h1>周煜</h1>`。Run: `npm run build`
Expected: `dist/index.html` 存在，构建成功

- [ ] **Step 4: 验证 TypeScript**

Run: `npm run check`
Expected: 0 error

---

### Task 2: 设计 Token 与全局样式（Apple HIG）

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/global.css`, `tests/contrast.test.mjs`

**Interfaces:**
- Consumes: Task 1 的构建脚本
- Produces: `--label` / `--label-2` / `--placeholder` / `--bg-grouped` / `--bg-cell` / `--fill-2` / `--accent` / `--accent-fill` / `--accent-text` / `--radius-sm|md|lg` / `--space-1..8` / `--dur` / `--ease`；两套值分别在 `:root` 与 `@media (prefers-color-scheme: dark)`

- [ ] **Step 1: 写 contrast 失败测试**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { collectTextPairs, contrastRatio } from '../scripts/lib/color.mjs';

test('all text pairs reach 4.5:1 in light and dark', () => {
  const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
  const { light, dark } = collectTextPairs(css);
  for (const scheme of ['light', 'dark']) {
    for (const { name, fg, bg } of scheme === 'light' ? light : dark) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= 4.5, `${scheme} ${name}: ${ratio.toFixed(2)}:1 < 4.5:1`);
    }
  }
});
```

- [ ] **Step 2: 写 scripts/lib/color.mjs**

导出 `blend(fg, bg)`（半透明按 `a×fg+(1−a)×bg` 混合）、`luminance(rgb)`（sRGB 线性化 + `0.2126R+0.7152G+0.0722B`）、`contrastRatio(fg, bg)`、`collectTextPairs(css)`（从 `:root` 与 dark media block 解析 token，产出文字/背景配对：`label` on `bg-grouped`、`label` on `bg-cell`、`label-2` on 两者、`placeholder` on `bg-cell`、白字 on `accent-fill`、`accent-text` on `bg-cell`）。

- [ ] **Step 3: 运行测试确认失败**

Run: `npm test`
Expected: FAIL，报 `collectTextPairs` 或文件不存在

- [ ] **Step 4: 写 tokens.css**

按 spec §6.2 的确切值写入；`--label-2` 亮 `rgba(60,60,67,0.73)` / 暗 `rgba(235,235,245,0.6)`，`--placeholder` 亮 `rgba(60,60,67,0.76)` / 暗同 `--label-2`。若某配对低于 4.5:1，只调颜色不改字号。

- [ ] **Step 5: 写 global.css**

系统字体栈 `-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`；正文 `font-size: 1.0625rem`；`* { box-sizing: border-box }`；`html { overflow-x: hidden }`；`:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }`；三个媒体查询块：`prefers-reduced-motion`（`--dur: 0.01ms`、禁用 transition/animation）、`prefers-reduced-transparency`（`backdrop-filter: none` + 不透明填充）、`prefers-contrast: more`（加强 `--fill-2` 与边框）。触控目标 mixin 类 `.tap-44 { min-width:44px; min-height:44px }`，宽屏覆盖为 28px。

- [ ] **Step 6: 运行测试确认通过**

Run: `npm test`
Expected: PASS，输出每个配对的比值

- [ ] **Step 7: 构建验证**

Run: `npm run build`
Expected: 成功

---

### Task 3: 内容 Schema 与脱敏数据

**Files:**
- Create: `src/content.config.ts`, `src/content/blog/*.md`（4 篇）, `src/content/projects/*.md`（13 条）, `scripts/lib/sensitive.mjs`, `tests/sanitize.test.mjs`
- Modify: 无

**Interfaces:**
- Consumes: Task 1
- Produces: `blog` collection（id/title/date/description/tags/draft）与 `projects` collection（id/title/kind/order/category/stack/summary/featured/cover/images/demoUrl/highlights/abstract）；`findSensitiveTerms(text)` 返回命中词数组

- [ ] **Step 1: 写 sanitize 失败测试**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSensitiveTerms } from '../scripts/lib/sensitive.mjs';

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('no sensitive client names or internal codenames in source', () => {
  const bad = [];
  for (const file of walk(fileURLToPath(new URL('../src', import.meta.url)))) {
    if (!/\.(md|astro|vue|ts|js|json)$/.test(file)) continue;
    const hits = findSensitiveTerms(readFileSync(file, 'utf8'));
    if (hits.length) bad.push(`${file}: ${hits.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});
```

- [ ] **Step 2: 写 scripts/lib/sensitive.mjs**

导出 `findSensitiveTerms(text)`；词表至少含：中原油田、长水机场、湖南师大、湖南第一师范、一师范、莆田八方码头、焦煤、威胜、旺远、泉涌、德扬、WonHES、MDM、hndshf、jmgd、ptbfmt、jdbc、GitLab、内网 IP 正则（`(?:\d{1,3}\.){3}\d{1,3}`）。**注意**：词表文件本身（`scripts/lib/sensitive.mjs`）被测试排除（只扫 `src/`）。

- [ ] **Step 3: 运行测试确认失败**

Run: `npm test`
Expected: FAIL（src 尚空时也要 FAIL 于其他断言或空集通过；若意外 PASS，先加一条自检用例确认 `findSensitiveTerms('德扬')` 非空）

- [ ] **Step 4: 写 content.config.ts**

使用 Astro 5 `defineCollection` + `glob()` loader（`astro/loaders`）。`blog` schema：`title` string、`date` coerce.date()、`description` string、`tags` string[] 默认 []、`draft` boolean 默认 false。`projects` schema：`title` string、`kind` z.enum(['personal','company'])、`order` number、`category` string、`stack` string[]、`summary` string、`featured` boolean 默认 false、`cover` string optional、`images` string[] 默认 []、`demoUrl` string optional、`highlights` string[] 默认 []、`abstract` boolean 默认 false。

- [ ] **Step 5: 写 13 条项目 entry**

3 条 personal（smart-warehouse / urban-building / webtopo），按 spec §8.1 的标题、技术栈、亮点、demo URL 与截图相对路径填写；`abstract: false`、`featured: true`。10 条 company，按 spec §8.3 只写行业 category + stack + summary，`abstract: true`，**不写 cover / images**。所有文案用通用行业词，不出现专名。

- [ ] **Step 6: 写 4 篇重写文章**

`src/content/blog/`：① `project-panorama.md`《这两年我做的前端项目》——按行业抽象叙述，删全部客户名；② `webtopo-editor.md` 拓扑编辑器技术复盘；③ `toolbox-miniprogram.md` 个人工具箱小程序复盘；④ `jekyll-to-astro-threejs.md` 从 Jekyll 到 Astro + Three.js 重构记录。每篇 frontmatter 齐全，正文用中文，标题与描述不出现专名。

- [ ] **Step 7: 运行测试与构建**

Run: `npm test && npm run check && npm run build`
Expected: 全 PASS，0 error，构建成功

---

### Task 4: 3D 分层（tier 纯函数 + 单 context 管理器）

**Files:**
- Create: `src/lib/scene-tier.ts`, `src/components/three/SceneManager.ts`, `src/components/three/GlobalCanvas.astro`, `tests/scene-tier.test.mjs`

**Interfaces:**
- Consumes: Task 2 的 `--dur` / `--ease`（仅 CSS 侧）；Task 1 的 three 依赖
- Produces: `resolveSceneProfile(input): SceneProfile`；`SceneManager.setScene(name)` / `setPointer(x,y)` / `setScrollProgress(p)` / `transitionTo(name, ms)` / `dispose()`；`GlobalCanvas.astro` 暴露 `data-scene` 属性供换页切换

- [ ] **Step 1: 写 tier 失败测试**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSceneProfile } from '../src/lib/scene-tier.ts';

test('reduced motion forces static fallback', () => {
  const p = resolveSceneProfile({ gpuTier: 'high', reducedMotion: true, reducedTransparency: false, viewportWidth: 1440 });
  assert.equal(p.staticFallback, true);
  assert.equal(p.particleCount, 0);
});

test('low tier and narrow viewport reduce load', () => {
  const p = resolveSceneProfile({ gpuTier: 'low', reducedMotion: false, reducedTransparency: false, viewportWidth: 390 });
  assert.equal(p.postprocessing, false);
  assert.ok(p.particleCount <= 600);
  assert.equal(p.dpr, 1);
});
```

> Node 直接 import `.ts` 需 Node 22+ 的 type stripping；若环境 Node 版本较低，改为把纯函数写在 `src/lib/scene-tier.mjs` 并从 TS 侧 import，测试指向 `.mjs`。

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 scene-tier**

`type GpuTier = 'high'|'medium'|'low'`；`interface SceneProfile { particleCount:number; postprocessing:boolean; dpr:number; staticFallback:boolean }`。规则：reducedMotion 或 reducedTransparency 或 viewportWidth < 640 → `staticFallback:true, particleCount:0`；否则 high → 4200 粒子 / postprocessing true / dpr = min(devicePixelRatio, 2)；medium → 1800 / false / 1.5；low → 600 / false / 1。`detectGpuTier()` 用WebGL renderer 字符串或 `navigator.hardwareConcurrency` 粗判，失败回退 `low`。

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: PASS

- [ ] **Step 5: 实现 SceneManager**

持有唯一 `WebGLRenderer`（单 canvas、单 context）；`setScene(name)` 按 `home|projects|blog|article|about` 切换预建 group 的可见性与相机目标位姿；`transitionTo()` 用 `requestAnimationFrame` 在 `--dur` 时长内对相机 position / lookAt 做 ease 插值，`staticFallback` 时直接跳到目标；`setPointer` / `setScrollProgress` 驱动粒子的轻微位移（**视差级，不做严格几何重组**）；`dispose()` 释放 geometry/material/renderer。`prefers-reduced-motion` 变化时监听 media query 并即时切到静态。

- [ ] **Step 6: 实现 GlobalCanvas.astro**

`<canvas transition:persist data-global-canvas>` 固定在 layout 顶层、z-index 低于内容；内联脚本在 `astro:after-swap` 时读取 `document.body.dataset.scene` 调 `sceneManager.setScene()`；`staticFallback` 时渲染 CSS 渐变背景替代。断言源码包含 `transition:persist` 与 `data-global-canvas`。

- [ ] **Step 7: 构建验证**

Run: `npm run build && npm test`
Expected: 成功

---

### Task 5: BaseLayout 与导航（Liquid Glass 仅功能层）

**Files:**
- Create: `src/layouts/BaseLayout.astro`, `src/components/vue/SiteNav.vue`, `src/components/vue/MobileTabBar.vue`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: Task 2 tokens、Task 4 `GlobalCanvas.astro`
- Produces: `BaseLayout` props `{ title, description, scene, ogImage? }`；`body` 带 `data-scene={scene}`；导航项固定 4 项：首页 `/`、项目 `/projects/`、文章 `/blog/`、关于 `/about/`

**注意**：按 Apple `dark-mode.md › Best practices`，不提供站内明暗切换控件；`SiteNav.vue` 里禁止出现 theme toggle。

- [ ] **Step 1: 写 BaseLayout.astro**

引入 `tokens.css` / `global.css`；`<html lang="zh-CN">`；`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`；canonical / OG / Twitter meta；`<ClientRouter />`（Astro 5 的 View Transitions）；包 `<GlobalCanvas />`；`<slot />`；页脚邮箱与 GitHub 链接（纯文本链接，非按钮）。`body` 上写 `data-scene`。

- [ ] **Step 2: 写 SiteNav.vue（宽屏）**

顶部固定导航；`backdrop-filter: blur(24px) saturate(1.4)` + 半透明 `--bg-cell` + 1px 高光边；单色标签；当前项用 `--accent` 且仅图标 / 下划线着色；每项最小 28×28；键盘可达，`aria-current="page"` 标记当前项。

- [ ] **Step 3: 写 MobileTabBar.vue（窄屏）**

`@media (max-width: 899px)` 显示，底部固定；4 个 tab，每个 ≥ 44×44；`aria-current` 同上；`padding-bottom: env(safe-area-inset-bottom)`；无禁用项。

- [ ] **Step 4: 首页接入 layout 并构建**

`src/pages/index.astro` 用 BaseLayout 包裹占位内容，`scene="home"`。Run: `npm run build`
Expected: 成功，`dist/index.html` 含 `data-scene="home"`、`transition:persist` 编译产物、单一 `<canvas>`

---

### Task 6: 首页（Hero + 精选项目 + 最新文章）

**Files:**
- Modify: `src/pages/index.astro`
- Create: `src/components/vue/HeroIntro.vue`, `src/components/ProjectTeaser.vue`

**Interfaces:**
- Consumes: Task 3 `getCollection('projects')` / `getCollection('blog')`；Task 5 BaseLayout
- Produces: 首页三区块

- [ ] **Step 1: 写 HeroIntro.vue**

首屏：`周煜` 大字（Large Title 尺度）、`前端 / 可视化工程师` 副标题、一句话简介、GitHub / 邮箱 / 微博 / 知乎四个链接（图标 + `aria-label`，44×44）；文案浮在 canvas 之上，正文区不透明底板保证 4.5:1。副标题与简介从 `src/content/about.json`（Task 10 建）读取，暂可内联兜底。

- [ ] **Step 2: 写 ProjectTeaser.vue**

取 `projects.filter(p => p.kind==='personal' && p.featured).sort(by order)` 前 3 张卡；每张显示 `cover` 图 + 标题 + stack 标签；hover 用 CSS 3D `transform: perspective(800px) rotateX/rotateY`（≤ 6deg），不常驻 WebGL。链接到 `/projects/${id}/`。

- [ ] **Step 3: 组装首页并加最新文章列表**

`getCollection('blog').filter(!draft).sort(date desc).slice(0,3)`，列表项标题 / 日期 / 描述，链接 `/blog/${id}/`。

- [ ] **Step 4: 构建与浏览器检查**

Run: `npm run build && npm run preview`
Expected: 首页可见 3 张项目卡 + 3 篇文章；浏览器控制台 0 error；截图检查首屏 3D 与文案不重叠

---

### Task 7: 项目列表与详情页

**Files:**
- Create: `src/pages/projects/index.astro`, `src/pages/projects/[slug].astro`, `src/components/CompanyProjectWall.vue`, `public/images/projects/`（复制截图）

**Interfaces:**
- Consumes: Task 3 projects collection；Task 5 BaseLayout
- Produces: `/projects/` 与 `/projects/[slug]/`

- [ ] **Step 1: 复制个人项目截图**

从 `e:\Personal-Project\前端-v3-3D 智慧仓储数字孪生平台\docs\images\` 复制 `cover.jpg` / `04_final_digital_twin.png` / `15_cyber_digital_twin.png` / `11_studio_day_theme.png` / `18_truck_pbr_clearcoat.png` 到 `public/images/projects/warehouse/`；从 `前端-v3-3D 城市楼宇三维大屏\design\final\` 复制 `city.png` / `campus.png` / `building.png` 到 `public/images/projects/building/`；从 `前端-v3-拓扑图编辑器（个人）` 复制 `项目示意1.gif` / `项目示意2.gif` 到 `public/images/projects/webtopo/`。复制后逐张确认无客户 logo / 文字水印。

- [ ] **Step 2: 写项目列表页**

个人项目大卡网格（`cover` + 标题 + stack + summary + "查看详情"）；公司项目用 `CompanyProjectWall.vue`：每项为 CSS/SVG 抽象几何 + 通用行业 category + stack 标签，**无图片、无链接详情页**。

- [ ] **Step 3: 写项目详情页**

`getStaticPaths()` 只对 `kind==='personal'` 生成路径；页面展示 `images` 全部截图（`loading="lazy"`）、技术栈、亮点列表、`demoUrl` 外链；城市楼宇项目专门做"设计终稿 vs 实跑"对照区块。公司项目不生成详情页。

- [ ] **Step 4: 验证**

Run: `npm run build`
Expected: `dist/projects/index.html` 与 3 个 `dist/projects/*/index.html` 存在；`find public/images -path '*company*'` 无结果；grep `dist/` 无专名

---

### Task 8: 文章列表、详情、搜索

**Files:**
- Create: `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`, `src/components/vue/SearchBox.vue`, `src/components/TableOfContents.astro`

**Interfaces:**
- Consumes: Task 3 blog collection；Task 5 BaseLayout；Pagefind（Task 1）
- Produces: `/blog/`、`/blog/[slug]/`；`SearchBox` 接 Pagefind 静态索引

- [ ] **Step 1: 写文章列表页**

按 date 倒序，卡片显示标题 / 日期 / 描述 / tags；顶部 `<SearchBox client:load />`；无文章时显示邀请性空状态文案。

- [ ] **Step 2: 写文章详情页**

`getStaticPaths()` 排除 draft；渲染 Markdown body；代码块用 Shiki（Astro 内置）高亮；`<TableOfContents />` 侧栏带 sticky 刻度导轨；顶部阅读进度条（`prefers-reduced-motion` 下禁用动画）；正文区纯不透明背景。

- [ ] **Step 3: 接 Pagefind 搜索**

`SearchBox.vue` 在 `mounted` 时加载 `/pagefind/pagefind.js`，输入防抖 200ms，结果列表显示标题 + 摘要，链接到文章页；无结果文案明确。构建脚本已在 Task 1 生成索引。

- [ ] **Step 4: 验证**

Run: `npm run build && npm test`
Expected: 4 篇文章页存在；`dist/pagefind/` 存在；搜索脚本无报错

---

### Task 9: 关于页与 SEO 收尾

**Files:**
- Create: `src/pages/about.astro`, `src/content/about.json`, `public/robots.txt`, `src/pages/404.astro`
- Modify: `src/layouts/BaseLayout.astro`

**Interfaces:**
- Consumes: Task 5 BaseLayout
- Produces: `/about/`、`/404/`；`sitemap-index.xml` 由集成自动生成

- [ ] **Step 1: 写 about.json**

`name` / `title` / `bio` / `stack`（分组数组）/ `experience`（行业脱敏条目）/ 社交链接。不含任何专名。

- [ ] **Step 2: 写关于页与 404**

关于页读 about.json，展示简介、技能栈分组、经历摘要、联系方式；404 页返回首页按钮（1 个主按钮）。

- [ ] **Step 3: SEO 收尾**

`BaseLayout` 的 canonical 用 `new URL(Astro.url.pathname, Astro.site)`；`astro.config.mjs` 设 `site: 'https://<最终域名>.pages.dev'`（builder 先占位，站主后续可改）；`robots.txt` 允许抓取并指向 sitemap。

- [ ] **Step 4: 验证**

Run: `npm run build`
Expected: `dist/sitemap-index.xml`、`dist/robots.txt`、`dist/about/index.html`、`dist/404.html` 存在

---

### Task 10: Cloudflare Pages 部署配置

**Files:**
- Create: `.github/workflows/deploy.yml`（可选，若用 CF GitHub 集成则可省）, `wrangler.toml`（可选）, `README.md`
- Modify: `package.json`

**Interfaces:**
- Consumes: Task 1 构建脚本
- Produces: 可复现的部署说明

- [ ] **Step 1: 写 README**

中文说明：本地开发、构建、目录结构、如何新增文章 / 项目、脱敏规则清单、Cloudflare Pages 连接步骤（Build command `npm run build`，Output directory `dist`，Node 版本 20）、域名与镜像说明。

- [ ] **Step 2: 确认构建产物自包含**

Run: `npm run build && du -sh dist && find dist -name '*.html' | wc -l`
Expected: `dist` 含全部静态页与 pagefind 索引；无外部字体 / 图标请求

- [ ] **Step 3: 不自动部署**

说明：本次只在本地产出可部署静态站，实际 Cloudflare Pages 连仓库由站主操作（避免泄露 token）。

---

### Task 11: 全量验证

**Files:**
- Create: `tests/a11y-fallbacks.test.mjs`, `tests/build-output.test.mjs`
- Modify: 无

**Interfaces:**
- Consumes: 全部前序任务
- Produces: 交付前自动检查

- [ ] **Step 1: 写降级与焦点测试**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('CSS honors the three accessibility preferences and focus-visible', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  for (const q of ['prefers-reduced-motion', 'prefers-reduced-transparency', 'prefers-contrast']) {
    assert.match(css, new RegExp(q));
  }
  assert.match(css, /:focus-visible/);
  assert.match(css, /min-width:\s*44px/);
});

test('persistent canvas uses transition:persist', () => {
  const src = readFileSync(new URL('../src/components/three/GlobalCanvas.astro', import.meta.url), 'utf8');
  assert.match(src, /transition:persist/);
  assert.match(src, /data-global-canvas/);
});
```

- [ ] **Step 2: 写构建产物测试**

扫描 `dist/**/*.html`：每个页面恰好一个 `<canvas>`；无客户专名；公司项目卡无 `<img>`；`dist/pagefind/` 存在。

- [ ] **Step 3: 运行全部验证**

Run: `npm test && npm run check && npm run build`
Expected: 全 PASS

- [ ] **Step 4: 浏览器实测（两种宽度 + 两套配色）**

Run: `npm run preview`，用浏览器打开 `http://localhost:4321`，分别在 1440px 与 390px 宽下检查：无横向滚动、导航可用、tab bar 触控区达标、切换系统明暗后配色跟随、开启 reduced motion 后无动画、控制台 0 error。截图留存。

- [ ] **Step 5: 最终敏感扫描**

Run: `grep -r -E '中原油田|长水机场|湖南师大|威胜|旺远|泉涌|德扬|WonHES|jdbc' src/ dist/ || echo CLEAN`
Expected: 输出 `CLEAN`
