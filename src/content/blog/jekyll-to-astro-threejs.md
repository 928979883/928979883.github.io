---
title: 从 Jekyll 到 Astro + Three.js
date: 2026-12-18
description: 把个人博客整体重写为 Astro 静态站，用单个 WebGL context 贯穿全站 3D，同时把 Apple HIG 的克制带进设计。
tags: [前端, Astro, Three.js, 重构]
draft: false
---

旧博客是 Jekyll + GitHub Pages，主题本身不错，但用久了觉得表达空间不够：想加交互与 3D 场景时，Liquid 模板和零散的脚本显得力不从心。这次是整体重写，不是换主题。

## 为什么选 Astro

博客以内容为主，Astro 的 content collections 正好管理文章与项目元数据，静态输出保证首屏速度与 SEO。交互部分用 Vue islands 按需 hydrate，不会被模板语言限制。Three.js 作为 island，只在需要处加载。

## 单 WebGL Context

全站贯穿 3D 的难点是生命周期。Astro 的 View Transitions 默认会替换 DOM，canvas 会被销毁。做法是把 canvas 放进持久外壳，用 `transition:persist` 让它在换页时保留，由一个长生命周期的 `SceneManager` 持有唯一的 renderer。换页只切 scene 状态与相机位姿，不重建 context。

## Apple HIG 的约束

炫酷很容易变成装饰。我给自己设了几条硬约束：Liquid Glass 只允许出现在导航栏这类功能层，正文区一律不透明；所有文字在亮暗两套配色下都要达到 4.5:1；尊重 `prefers-reduced-motion`、低性能设备自动降级。这些约束反而让设计更聚焦。

## 脱敏

项目展示里，个人项目用真实截图，公司项目只做行业抽象——写行业与技术栈，不写客户名与内部系统代号。这条规则写进了自动化测试，源码与旧稿每次改动都会被扫描。

## 小结

重构的价值不只是换了一套技术栈，而是把"想做什么"和"能维护什么"重新对齐了一次。
