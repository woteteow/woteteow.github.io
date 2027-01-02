# Te_TTET — New Player Lab

在读自学新玩家的个人实验室网站（Minecraft 体素意象 × 克莱因蓝暗色视觉）。
官方网站：**https://woteteow.github.io/**

> 想看「我想改一句介绍 / 换个工具标签 / 加张作品图该去哪改」，请直接看 **[docs/MAINTENANCE.md](./docs/MAINTENANCE.md)**。

## 版权与使用说明（Copyright & Usage）

**Copyright © 2026 Te_TTET. All Rights Reserved，except where otherwise noted**

本仓库将源码公开在 GitHub，目的是记录学习与展示实现方式，**并不代表以 MIT / Apache 等开源许可证放弃版权**（本仓库未附加开源许可证，默认保留全部权利）。

- **欢迎做的事**：在 GitHub 站内 Fork 学习、阅读源码参考实现思路；如需在文章或项目中借鉴其中思路，欢迎注明作者 `Te_TTET` 并附上原站链接 `https://woteteow.github.io/`。
- **未经许可请勿做的事**：
  1. 将本网站整体或大部分页面原样搬运、镜像部署到其他地址；
  2. 使用或传播个人身份相关内容与素材，包括但不限于个人介绍文案、肖像照片（`public/images/portrait.png`）、Minecraft 皮肤与披风贴图（`skin.png` / `cape.png`）、昵称 `Te_TTET`；
  3. 将本网站冒充为自己原创的作品，或用于任何商业用途。
- **原创时间证明**：本项目的首次公开发布与历史修改记录均保存在本仓库的 Git Commit 记录及 GitHub Actions 部署记录中（含服务器时间戳），可作为原创权属凭证。
- **第三方组件说明**：项目使用的 React、GSAP 等第三方依赖遵循其各自原始许可证；Space Grotesk / JetBrains Mono 字体采用 SIL OFL 授权并本地自托管（`src/assets/fonts/`）；首屏立体字等参考过公开前端效果的组件仅用于个人学习展示。

## 技术栈与构建产物

- **源码层**：React 18（组件化封装）+ Vite 5（构建工具）+ GSAP（滚动与开场动效）+ 自写轻量 WebGL（3D 体素人物，约 7.5KB）+ 自定义 WebGPU / Canvas 2D 涟漪背景。
- **上线产物**：`npm run build` 后生成的 `dist/` 目录是**纯静态 `index.html` + `.css` + `.js` + 图片**，不需要 Node 后端，可直接托管在 GitHub Pages 等任何静态托管平台。
- **路径策略**：`vite.config.js` 配置了 `base: './'`，所有静态图片使用 `./images/...` 相对路径，因此根域名（`xxx.github.io`）和子路径（`xxx.github.io/repo`）部署都不会丢资源。

## 目录结构与职责（低耦合分层）

```text
├── index.html                     # HTML 入口（标题、favicon、首帧兜底、字体本地自托管）
├── vite.config.js                 # Vite 配置（相对 base、gsap 手动分包）
├── package.json                   # 依赖与脚本命令
├── public/                        # 原样拷贝到 dist 的静态资源（图片、favicon、boot.css、.nojekyll）
│   ├── images/                    # 只放当前页面真正用到的图片（WebP 预览约 260KB + 皮肤/肖像）
│   └── boot.css                   # 首帧兜底样式（App JS 到达前先画品牌底）
├── src/
│   ├── main.jsx                   # React 挂载点
│   ├── App.jsx                    # 页面骨架、顶部导航进度条、滚动锁与分区组装
│   ├── data/
│   │   └── portfolio.js           # 【唯一文案数据源】所有介绍、邮箱、工具标签、作品、链接都在这改
│   ├── components/                # 展示组件（一个文件负责一块界面）
│   │   ├── Nav.jsx                # 顶部导航 + GitHub 图标入口
│   │   ├── Hero.jsx               # 首屏：T 横杠眉线定位、立体标题、背景涟漪与 3D 人物挂载
│   │   ├── Profile.jsx            # 关于我：肖像、NOW 状态、邮箱复制、联系卡、PLAYER LOG
│   │   ├── Works.jsx              # 实验室：作品卡（仅图片区响应 hover/点击）+ 未解锁存档卡 + 弹窗
│   │   ├── Capabilities.jsx       # 工具箱与技能树 + 底部 TOOLBELT
│   │   ├── Contact.jsx            # 联系区：邮箱直达、社交链接、体素地平线、页脚
│   │   ├── ShapeWaves.jsx         # WebGPU 背景（仅在检测到真实 GPU 适配器时启用）
│   │   ├── shapeWavesShaders.js   # WebGPU WGSL 着色器纯字符串模块
│   │   ├── ShapeWavesFallback.jsx # Canvas 2D 降级版涟漪（无 WebGPU 环境自动使用）
│   │   ├── DepthText.jsx          # 首屏多层 3D 立体字组件（含呼吸缩放支持）
│   │   ├── VoxelAvatar3D.jsx      # 自写 WebGL 皮肤 UV 3D 人物（约 7.5KB，离屏自动停渲染）
│   │   ├── BorderGlow.jsx         # 卡片边缘跟随辉光组件（含独立 CSS）
│   │   └── VoxelMark.jsx          # 品牌体素小图标与像素图标
│   ├── hooks/
│   │   └── usePortfolioMotion.js  # 全站开场帷幕 + GSAP ScrollTrigger 滚动动效编排
│   └── styles/                    # 样式按模块拆分，由 global.css 按原层叠顺序 @import 汇总
│       ├── global.css             # 仅放 @import 清单，请勿在此写具体规则
│       ├── base.css / buttons.css / nav.css / hero.css / sections.css
│       ├── profile.css / works.css / capabilities.css / contact.css
│       ├── particles.css / intro-shutter.css / responsive.css
└── .github/workflows/deploy.yml   # GitHub Actions：push 后自动 npm ci + build + 发布 Pages
```

## 本地开发与打包命令

```bash
# 1. 安装依赖（第一次拉下代码后执行）
npm install

# 2. 本地开发预览（默认 http://127.0.0.1:5173，改文件即时热更新）
npm run dev

# 3. 打包生产版本到 dist/ 目录
npm run build

# 4. 本地预览打包后的生产版本（http://127.0.0.1:4173）
npm run preview
```

## 部署说明（GitHub Pages 自动部署）

1. 仓库托管在 GitHub，推送到 `main` 分支。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **`GitHub Actions`**。
3. `.github/workflows/deploy.yml` 会在每次 push 到 `main` 时自动完成安装依赖、打包、上传 `dist` 并发布，无需本地手动上传 `dist` 或维护 `gh-pages` 分支。

## 工程约定（防止变回「屎山」的规则）

- 文案、邮箱、链接、标签一律进 `src/data/portfolio.js`，**不要硬编码进 JSX**。
- 样式写进对应模块的 CSS 文件（如首屏改 `hero.css`），保持 `global.css` 只做 `@import` 清单且顺序不变；`responsive.css` 永远最后加载。
- `public/images/` 只放页面真实引用的图片；废弃素材移入本地 `assets-backup/`（已 gitignore），不要打包进线上包。
- 新增的 `requestAnimationFrame` 或监听器必须在清理函数（`return () => ...`）中释放，离屏/切后台时暂停循环。
