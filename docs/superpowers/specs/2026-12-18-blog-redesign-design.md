# 个人博客重构设计文档

日期：2026-12-18
作者：周煜（站主） / 协作设计
状态：待站主批准

---

## 1. 意图与 why

把现有 Jekyll 个人博客重做成一个**技术记录 + 作品展示**的个人站。站主明确表达：现有 Jekyll 主题"不美观"，希望 UI 参考 Apple HIG 的克制与精致，同时全站贯穿 Three.js 的 3D 视觉，做到"美观炫酷"。受众是同行与潜在招聘方，首要目标是在访客打开的头几秒建立"前端 / 可视化工程师"的专业印象，其次提供可阅读的技术文章与可浏览的项目档案。

改造是**整体重写**，不是套主题：内容层、视觉层、交互层全部重做；技术栈从 Jekyll 迁移到 Astro；托管从 GitHub Pages 迁移到 Cloudflare Pages。

## 2. Goals / Non-goals / Anti-goals

**Goals**
- 首屏 3D 场景建立专业印象，访客滚动过程中持续有空间感但不牺牲阅读
- 独立项目页：3 个个人项目用真实截图重点展示，公司项目用行业脱敏的抽象表达
- 4 篇旧文章全部重写，适配新站语气与视觉
- Apple HIG 基线：语义色、系统字体栈、4.5:1 对比度、44×44 触控区、键盘可达、`prefers-reduced-motion` / `prefers-reduced-transparency` / `prefers-contrast` 三个降级路径
- 免费托管、自动部署、静态输出、SEO 友好

**Non-goals**
- 不做后端、CMS、登录、评论系统（页脚保留邮箱 / GitHub 作为联系方式）
- 不做旧站的像素级还原
- 不引入付费服务或需要备案的域名

**Anti-goals（做了就算失败）**
- 把公司内部截图、客户名、系统代号、内网 IP / 域名 / 账号原样发布到公网
- Liquid Glass 玻璃效果铺到正文 / 卡片等内容层（Apple 明确禁止，`liquid-glass.md › Where the material belongs`）
- 为炫酷牺牲正文可读性：长动画阻塞阅读、低对比度文字、移动端卡顿
- 移动端 / 低性能设备上一刀切的高负载 3D

## 3. 约束

**脱敏边界（站主已确认：行业脱敏）**
- 可写：行业 categories（综合能源 / 校园双碳 / 港口能源 / 建筑能耗 / 计量收费等）、抽象职能描述、通用技术栈（Vue2/Vue3、React、Spring Boot、ECharts、Oracle/MySQL、微前端 wujie、WebSocket）
- **通用行业词可作类别标签**：机场 / 学校 / 码头 / 油田 / 港口 / 能源 这类通用名词允许；**具体专名禁止**：中原油田、昆明长水机场、湖南师大 / 一师范、莆田八方码头、焦煤集团、威胜、旺远、泉涌、德扬等
- 禁写：客户全名、内部系统代号（WonHES / MDM / hndshf / jmgd / ptbfmt）、内网 / 公网 IP、域名、GitLab / SSH 地址、jdbc 连接串、账号密码、内部文档名、含真实数据或客户标识的截图
- 公司项目**不展示真实截图**，改用 CSS / SVG 抽象几何卡配技术栈标签（不常驻 WebGL，见 §6.4）

**Apple 设计约束（详见 §6）**
- Web 构建轨道：`references/web-build.md`；宽屏 macOS-like、窄屏 iOS-like
- 光暗跟随系统，不提供站内切换（`dark-mode.md › Best practices`）
- 玻璃仅用于浮动导航层；内容层用标准背景

**站主已知信息（来自 `_config.yml` 与确认）**
- 姓名：周煜；头衔：前端 / 可视化工程师
- GitHub：`928979883`；邮箱：`928979883@qq.com`；微博：`zhouyuworld`；知乎：`dian-hua-ju-zi`
- 现有站点：`https://928979883.github.io`；`CNAME` 文件仅注释，无自定义域名
- 头像：`/images/favicon.svg`（沿用或重绘）

## 4. Approaches（方案对比与选择）

| 方案 | 做法 | 优点 | 缺点 |
|---|---|---|---|
| A | Jekyll 原站改造：手写 Three.js + CSS token | 零迁移、SEO 天然好、写作体验不变 | 全站场景切换 / 状态靠手写，代码组织散，3D 与各页耦合重 |
| B | Vue3 + Vite + Three.js：组件化 3D，Pinia 管状态，markdown-it 渲染文章 | 主力栈，复杂交互最好写 | 要重建写作流水线，SEO 需 prerender 额外处理 |
| **C（已选）** | **Astro + Vue islands + Three.js**：Astro 管内容 / 静态输出 / SEO，Vue 组件承载交互，Three.js 作为 island 按需 hydrate | 内容站最优架构，首屏快，3D 只在需要处加载，Cloudflare Pages 一键部署 | 多一层 Astro 语法（接近 HTML，成本低） |

选 C 的理由：这是内容为主的站，Astro 的 content collections 正好管理重写后的 4 篇文章与项目元数据；静态输出保证首屏与 SEO；Vue island 让 3D 和交互组件保持组件化，不被模板语言限制。

## 5. 技术栈与托管（已定）

- **框架**：Astro（静态输出） + Vue 3 islands（`@astrojs/vue`） + TypeScript
- **3D**：Three.js（原生，不引入 R3F）；单一 WebGL context；按页组织 scene 模块
- **内容**：Astro content collections，Markdown（`.md` / `.mdx`）文章与项目数据
- **搜索**：静态客户端索引（Pagefind 或等价轻量方案），不依赖后端
- **样式**：全局 CSS + CSS variables 作为 token；Astro scoped styles 用于页面级；Vue 组件用 scoped
- **托管**：Cloudflare Pages，连接 GitHub 仓库自动部署；免费 `*.pages.dev` 域名（保留 `github.io` 作为可选镜像，非必需）
- **构建**：`npm run dev` / `npm run build` / `npm run preview`；构建产物 `dist/`
- **SEO**：每页 canonical、OG / Twitter meta、`sitemap.xml`（`@astrojs/sitemap`）、`robots.txt`

## 6. 视觉与交互系统

### 6.1 两层模型（Apple `liquid-glass.md`）
- **Content layer（内容层）**：正文、文章列表、项目卡片、图片 → 不透明 / 标准材质背景，**不使用玻璃**
- **Functional layer（功能层）**：顶部导航、浮动控件 → 唯一可用 Liquid Glass 的地方；`backdrop-filter: blur(20-40px) saturate(1.4)` + 半透明填充 + 1px 高光边
- 滚动边缘效果：内容滚动到导航栏下方时渐隐，而不是在导航下铺实色

### 6.2 Token（`references/tokens.md`，来源已标注）
- 语义色沿用 Apple 命名：`--label` / `--label-2` / `--bg-grouped` / `--bg-cell` / `--fill-2` / `--accent` / `--accent-fill` / `--accent-text`
- 亮色：`--accent #007aff`、`--accent-fill #0071ec`、`--accent-text #0062ce`、`--label #000000`、`--bg-grouped #f2f2f7`、`--bg-cell #ffffff`
- 暗色：`--accent #0a84ff`、`--accent-fill #0974df`、`--accent-text #3f9eff`、`--label #ffffff`、`--bg-grouped #000000`、`--bg-cell #1c1c1e`
- `--label-2`：亮 `rgba(60,60,67,0.73)` / 暗 `rgba(235,235,245,0.6)`；`--placeholder`：亮 `rgba(60,60,67,0.76)` / 暗 `rgba(235,235,245,0.6)`
- 间距 scale：4 / 8 / 12 / 16 / 20 / 24 / 32 px（skill suggestion）
- 圆角：10 / 14 / 22 px（skill suggestion，同心圆角规则）
- 字号：系统字体栈，正文 17px / 1.0625rem，标题按 Large Title 34 / Title1 28 / Title2 22 / Title3 20（Apple text）
- 动效：0.3–0.4 s，`cubic-bezier(0.32, 0.72, 0, 1)`（skill suggestion）
- 对比度：所有文字 4.5:1（本 skill 比 Apple 更严，Apple 允许大字号 3:1）；`prefers-contrast: more` 强化填充与边框，`prefers-reduced-transparency` 用不透明回退

### 6.3 签名元素（Craft / Delight）
全站一个可记住的元素：**贯穿全屏的 3D 粒子星阵**。它从首页 Hero 的核心视觉出发，页面转场时相机做空间位移，文章 / 项目页退到背景层低亮度运行。它属于"可视化工程师"这个产品本身，不是装饰。除此之外保持安静：一屏一个主按钮，导航单色，正文系统字体。

### 6.4 3D 场景规划（全站贯穿，但分级）
- **生命周期（关键架构决定）**：canvas 放在 BaseLayout 的持久外壳中，使用 Astro `transition:persist` 让它在 View Transition 换页时不被销毁；由一个长生命周期 `SceneManager` 持有**单一 WebGL context**，页面切换只切换 scene 状态与相机位姿，不重建 renderer。因此"单 context"与"每页独立管线"不矛盾：每页一套 scene 配置，共用一个 renderer
- **首页**：粒子星阵 / 几何体随鼠标轻微扰动；滚动驱动粒子向项目节点做轻度位移（视差级，不做严格几何重组），Hero 文案浮于其上
- **页面转场**：Astro View Transitions + 同一 renderer 内相机位置 / 朝向插值，0.3–0.4 s，可取消；`prefers-reduced-motion` 下直接切 scene，无插值
- **项目页**：个人项目卡片 hover 时用现有截图 + 轻量 CSS 3D 变换做视差；公司项目抽象几何卡用 CSS / SVG 静态绘制，**不常驻 WebGL**（避免多 context 与性能预算失控）
- **文章页**：背景层低亮度静态星点，正文区完全不透明，保证可读性
- **性能降级**：`detect-gpu` 或等效分级（high / medium / low）；移动端与 low 档减少粒子数、关闭后处理、降低 DPR；`prefers-reduced-motion` 下用静态渐变背景替代场景
- 技术上参考 AsukaBlog 的"单 WebGL context 状态机"，以本项目可读性优先做简化；不采用 futamura.dev 的"每页独立渲染管线"（与单 context 约束冲突）

### 6.5 响应式
- 窄屏（< 900px）：iOS-like，底部 tab bar 承载首页 / 项目 / 文章 / 关于；触控目标 ≥ 44×44
- 宽屏（≥ 900px）：macOS-like，顶部导航 + 内容最大宽度约束（建议 1200px）；触控目标 ≥ 28×28
- 布局按视口宽度切换，不按设备判断（skill suggestion）

## 7. 信息架构与页面

| 页面 | 路由 | 内容 |
|---|---|---|
| 首页 | `/` | Hero（名字 / 头衔 / 一句话 / 社交链接）+ 3D 星阵 + 精选项目预览（3 个）+ 最新文章列表 |
| 项目 | `/projects/` | 3 个个人项目大卡片（真实截图 + 技术栈 + 亮点），每张卡可点击进入详情页；公司项目抽象标签墙（行业 + 技术栈，无真实截图） |
| 项目详情 | `/projects/[slug]/` | 3 个个人项目各有详情页，承载多张截图、技术栈、"设计终稿 vs 实跑"对照叙事；公司项目无详情页，仅在列表页标签卡展示 |
| 文章 | `/blog/` | 重写后的文章列表（标签 / 搜索 / 归档） |
| 文章详情 | `/blog/[slug]/` | Markdown 渲染，代码高亮，目录，阅读进度 |
| 关于 | `/about/` | 简介、技能栈、经历（行业脱敏）、联系方式 |

导航：首页 / 项目 / 文章 / 关于（4 项，无禁用项，当前位置始终可见）。

## 8. 内容素材清单

### 8.1 个人项目（真实截图，重点展示）

1. **3D 智慧仓储数字孪生平台**
   - 路径：`e:\Personal-Project\前端-v3-3D 智慧仓储数字孪生平台`
   - 技术：Vue 3.5 + Vite 5 + TypeScript 5.6 + Three.js r169 + Blender GLTF
   - Demo：`https://smart-warehouse-umber.vercel.app`
   - 素材：`docs/images/` 下 20 张；重点 `cover.jpg`、`04_final_digital_twin.png`、`15_cyber_digital_twin.png`、`11_studio_day_theme.png`、`18_truck_pbr_clearcoat.png`
   - 亮点：赛博夜景 / 白昼双主题、7 台 AGV 闭环搬运、PBR 货车清漆车身、点击设备平滑运镜

2. **3D 城市楼宇三维大屏**
   - 路径：`e:\Personal-Project\前端-v3-3D 城市楼宇三维大屏`
   - 技术：Vue 3.5 + Vite + Three.js 0.186 + Blender MCP
   - Demo：`https://urban-building-dashboard.pages.dev/`
   - 素材：`design/final/{city,campus,building}.png`、`docs/images/{city,campus,building,interaction}.jpg`；"设计终稿 vs 实跑"对照图适合作品集叙事
   - 亮点：三级场景（区域 → 园区 → 楼宇）、真实加载进度、车流 / 喷泉动效、Cloudflare Pages 部署

3. **拓扑图编辑器（个人）**
   - 路径：`e:\Personal-Project\前端-v3-拓扑图编辑器（个人）`
   - 技术：Vue 3.3 + TypeScript + Vite 4 + Pinia + Element Plus + WindiCSS
   - 素材：根目录 `项目示意1.gif`、`项目示意2.gif`
   - 亮点：60 个电力 / 工业 SVG 图标、帧动画 / 连线流动、设备数据绑定、JSON 导入导出

### 8.2 其他个人项目（文字提及）
- 个人工具箱小程序（微信原生 + 云开发 + TDesign，6 个云函数，适老化字体）
- FaceIn & Cloud 学生管理小程序（微信云开发 + TDesign）
- 微信天气推送（Python + 和风天气 + 农历库）

### 8.3 公司项目（行业脱敏，抽象表达，无真实截图）
- 综合能源 SaaS 能耗监测平台（Vue2 + ECharts + G6 + Spring Boot + ActiveMQ）
- 校园双碳 / 综合能源管理（Vue2 + ECharts + 多数据源）
- 海外能源管理与计量数据管理（Vue2.7 + i18n + Spring Boot 微服务）
- 建筑能耗 / 电量核查系统（React 18 + TypeScript + MobX + Ant Design + ECharts）
- 港口 / 机场综合能源平台（Vue2 + ECharts + wujie 微前端）
- 抄表收费 SaaS（Vue2 + ECharts GL + WebSocket）
- 电能量采集监测（Vue2 + ECharts）
- 校园智慧节水平台（Vue2 + BMapGL + 桑基图 / 热力图）
- 物流园移动端（uni-app + uView）
- 企业官网改版（Next.js / Vue3 管理后台）

### 8.4 文章（4 篇全部重写）
- 项目全景 → 重写为脱敏版《这两年我做的前端项目》或拆入项目页
- 拓扑图编辑器 → 技术复盘
- 个人工具箱小程序 → 技术复盘
- 旧博客搭建（Blog1）→ 改为《从 Jekyll 到 Astro + Three.js》重构记录

## 9. 文件结构（新建于当前仓库）

```
src/
  content/
    blog/          # 重写后的 4 篇 Markdown
    projects/      # 项目元数据（含脱敏与公司标记）
  components/
    three/         # HeroScene.astro / SceneManager.ts / transitions.ts
    vue/           # Vue islands（Nav, ProjectCard, SearchBox 等）
  layouts/         # BaseLayout.astro, BlogPost.astro
  pages/           # index, projects, projects/[slug], blog, blog/[slug], about
  styles/tokens.css
  styles/global.css
public/
  images/projects/ # 从个人项目复制的真实截图
astro.config.mjs
package.json
```

旧 Jekyll 文件（`_config.yml`、`_posts/`、`_layouts/`、`_includes/`、`_sass/`、`style.scss`、`index.html` 等）保留作归档或删除，由 builder 决定（见 §10）。

## 10. 留给 builder 的决定

以下事项文档不预决策，builder 可按实现便利自行决定并在实现中标注：
- 旧 Jekyll 文件是删除还是移入 `archive/` 保留（不破坏 git history）
- 具体配色 hex 微调（须保持 4.5:1 对比度并通过 contrast 检查）
- Pagefind vs 其他静态搜索方案
- Three.js 场景的具体几何 / shader 实现细节
- 文章正文的最终措辞与标题
- 域名最终使用 `*.pages.dev` 还是后续绑定自定义域名
- 是否在 Cloudflare Pages 之外保留 GitHub Pages 镜像

## 11. 验证清单（交付前必过）
- `npm run build` 成功，产物可静态托管
- 对比度脚本对所有文字对通过 4.5:1（亮 / 暗两套）
- 窄屏与宽屏都能用，触控目标达标，无横向滚动
- `prefers-reduced-motion` / `prefers-reduced-transparency` / `prefers-contrast: more` 下降级正常
- 键盘可导航，所有交互有可见 focus
- 全站 grep 无客户名、IP、内网域名、账号密码、内部系统代号
- 公司项目页无真实截图
- 浏览器控制台无报错
