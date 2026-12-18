# 周煜的个人博客

一个基于 **Astro + Vue islands + Three.js** 的静态个人站：Apple HIG 视觉基线、全站贯穿的单 WebGL context 3D、技术文章与作品展示。托管在 Cloudflare Workers（静态资产）。

在线地址：`https://zhouyu-blog.928979883.workers.dev`

## 特性

- 首屏 3D 粒子星阵，单 WebGL context 跨页面持久（`transition:persist`）
- 亮 / 暗跟随系统，所有文字 4.5:1 对比度，尊重 reduced-motion / reduced-transparency / increased-contrast
- 宽屏 macOS-like 顶部玻璃导航；窄屏 iOS-like 底部 tab bar（44px 触控区）
- 个人项目真实截图 + 项目详情页；公司项目行业脱敏抽象卡
- Pagefind 静态全文搜索、Shiki 代码高亮、文章目录与阅读进度
- sitemap / canonical / OG meta，纯静态输出

## 本地开发

需要 Node.js 20+（推荐 22/24）。

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 输出到 dist/，并生成 Pagefind 索引
npm run preview  # 预览构建产物
npm test         # 对比度、脱敏、3D 降级等验证
npm run check    # TypeScript / Astro 检查
```

> Windows 环境注意：如果 `node --test` 报 bad option，说明用的是旧版 Node（v14）。用 `nvm use 24` 或把 Node 20+ 加入 PATH。

## 目录结构

```
src/
  content/
    blog/            # 文章 Markdown
    projects/        # 项目元数据 Markdown
    about.json       # 个人简介 / 社交链接
  components/
    three/           # SceneManager + GlobalCanvas（3D）
    vue/             # SiteNav / MobileTabBar / SearchBox
    *.astro          # Hero / 项目卡 / TOC
  layouts/           # BaseLayout
  pages/             # 首页 / 项目 / 文章 / 关于 / 404
  lib/               # scene-tier 纯函数
  styles/            # tokens.css / global.css
public/images/       # 个人项目真实截图
scripts/lib/         # 对比度与脱敏检测辅助
tests/               # node:test 验证脚本
docs/superpowers/    # 设计文档与实现计划
```

旧的 Jekyll 文件（`_config.yml`、`_posts/`、`_layouts/` 等）作为归档保留，不参与 Astro 构建。

## 新增文章

在 `src/content/blog/` 下新建 `slug.md`：

```yaml
---
title: 文章标题
date: 2026-12-18
description: 一句话摘要
tags: [前端, Three.js]
draft: false
---
```

正文用 Markdown。`npm run build` 会自动生成详情页、TOC 与搜索索引。

## 新增项目

在 `src/content/projects/` 下新建 `slug.md`。个人项目（`kind: personal`）填 `cover`、`images`、`demoUrl`、`highlights`，截图放到 `public/images/projects/`。公司项目（`kind: company`）只写行业 `category`、`stack`、`summary`，**不填图片**。

## 脱敏规则（必须遵守）

公司项目只展示行业与技术栈，不出现以下内容——`npm test` 会自动扫描 `src/` 并在命中时失败：

- 客户专名与具体地名（词表维护在 `scripts/lib/sensitive.mjs`，该文件不随站点发布；规则本身不在此罗列）
- 内部系统代号
- IP 地址、内网域名、仓库地址、数据库连接串、账号密码
- 含客户标识或真实业务数据的截图

通用行业词（机场 / 学校 / 码头 / 油田 / 港口 / 能源）可作分类标签。

## 部署到 Cloudflare Workers（Git 自动部署）

仓库根目录的 `wrangler.toml` 用 `[assets]` 把 Astro 构建产物 `dist/` 作为静态资产发布。push 到 `master` 即触发自动构建与部署。

1. Cloudflare Dashboard → Workers & Pages → Create → **来自 Git 仓库 → 使用 GitHub 继续**，选择本仓库，生产分支 `master`。
2. 构建配置（注意走 Workers，不是 Pages）：
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Node version: 20 或更高（环境变量 `NODE_VERSION=20`）
3. 部署完成后得到 `https://zhouyu-blog.928979883.workers.dev`；`astro.config.mjs` 的 `site` 与 `public/robots.txt` 的 sitemap 地址与此保持一致，改域名后需重新构建。
4. 可选：绑定自定义域名（无需备案的境外域名可直接绑；国内访问建议自行评估）。

旧站 GitHub Pages 可作为镜像保留，但本项目默认以 Cloudflare Workers 为准。

## 设计依据

- `docs/superpowers/specs/2026-12-18-blog-redesign-design.md` — 设计文档
- `docs/superpowers/plans/2026-12-18-blog-redesign.md` — 实现计划
- Apple Human Interface Guidelines（通过 apple-design skill 的 token 与对比度校验）
