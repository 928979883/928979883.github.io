---
title: 3D 城市楼宇三维大屏
kind: personal
order: 2
category: 数据可视化
stack: [Vue 3, Vite, Three.js, Blender MCP, Cloudflare Pages]
summary: 区域 → 园区 → 楼宇三级三维下钻的数字城市演示，车流与喷泉动效、真实加载进度与失败恢复，设计终稿与实跑效果一一对照。
featured: true
cover: /images/projects/building/design-city.png
images:
  - /images/projects/building/design-city.png
  - /images/projects/building/design-campus.png
  - /images/projects/building/design-building.png
  - /images/projects/building/interaction.jpg
demoUrl: https://urban-building-dashboard.pages.dev/
highlights:
  - 三级场景（区域 / 园区 / 楼宇）平滑下钻
  - Blender MCP 烘焙 AO 与间接光
  - 真实字节加载进度与失败恢复
  - 设计终稿 vs 实跑对照
abstract: false
---

演示设定为概念场景，不含真实业务数据。所有模型通过 Blender MCP 生成并烘焙光照，前端记录真实加载字节数驱动进度条；仓库中保留了设计终稿与实际运行的逐项对照，便于复盘还原度。
