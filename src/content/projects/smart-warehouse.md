---
title: 3D 智慧仓储数字孪生平台
kind: personal
order: 1
category: 数字孪生
stack: [Vue 3, Vite, TypeScript, Three.js, Blender, GLTF]
summary: 一个从零手搓的 3D 仓储数字孪生：七台 AGV 按闭环路线自动搬运，昼夜主题无损切换，点击设备平滑运镜并显示全息遥测卡片。
featured: true
cover: /images/projects/warehouse/cover.jpg
images:
  - /images/projects/warehouse/04_final_digital_twin.png
  - /images/projects/warehouse/15_cyber_digital_twin.png
  - /images/projects/warehouse/11_studio_day_theme.png
  - /images/projects/warehouse/18_truck_pbr_clearcoat.png
demoUrl: https://smart-warehouse-umber.vercel.app
highlights:
  - 赛博夜景 / 白昼双主题无损切换
  - 7 台 AGV 闭环搬运与动态货物区
  - PBR 货车清漆车身材质
  - 点击设备平滑运镜 + 全息 HUD 吸附卡片
abstract: false
---

场景全部由 Blender 建模导出 GLTF，在 Three.js 中用一个 `WarehouseScene` 统一管理灯光、材质与动画状态。昼夜切换通过材质参数与后处理整体过渡，不重建场景；AGV 沿预设闭合路径循环，货物区与轨道独立分组以避免 z-fighting。
