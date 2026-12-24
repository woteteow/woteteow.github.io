# 维护手册（改文案 / 换图 / 发布更新 / 排错）

这份文档给半年后的你、或者第一次接手这个项目的朋友看。原则：**90% 的日常改动只需要打开一个文件 `src/data/portfolio.js`**。

---

## 1. 我想改内容，去哪改？（对照表）

先运行 `npm run dev` 打开 `http://127.0.0.1:5173/`，边改边看效果。

| 你想改什么 | 打开哪个文件 | 找哪个字段 / 位置 |
|---|---|---|
| 邮箱、GitHub 链接、所在城市 | `src/data/portfolio.js` | `profile` 里的 `email` / `github` / `location` |
| 首屏大标题（A NEW / PLAYER?!） | `src/components/Hero.jsx` | 两个 `<DepthText text="..." />` 的 `text` 属性 |
| 首屏顶部 badge | `src/data/portfolio.js` | `profile.heroBadge` |
| 关于我介绍正文 | `src/data/portfolio.js` | `profile.intro`（数组，每字符串是一段） |
| NOW 当前状态一句话 | `src/data/portfolio.js` | `profile.now` |
| 四个小指标（LV.18、在读、自学…） | `src/data/portfolio.js` | `profile.stats` |
| 页脚版权行 | `src/components/Contact.jsx` | `contact__footer-left` 里的文字 |
| 成长日志（PLAYER LOG） | `src/data/portfolio.js` | `profile.timeline` |
| 作品卡片（第 1 张个人网站） | `src/data/portfolio.js` | `works` 数组第 1 项（`title`、`titleCn`、`desc`、`tags`） |
| 团队项目卡（第 2 张 C 语言刷题站） | `src/data/portfolio.js` | `works` 数组第 2 项（`kind: 'external'`，含 `quizUrl`、`repoUrl` 弹窗外链） |
| 导航站首页 UI 主题卡（第 3 张） | `src/data/portfolio.js` | `works` 数组第 3 项（`kind: 'external'`，含 `liveUrl`、`repoUrl` 弹窗外链） |
| 「未解锁存档」收尾卡 | `src/data/portfolio.js` | 无需手动维护：`labWorks` 会自动把它追加在 `works` 末尾，编号和占列随作品数自动调整 |
| 工具箱三张卡（日常在用/正在学/兴趣） | `src/data/portfolio.js` | `capabilities` 数组（改 `desc` 描述和 `tags` 标签） |
| 底部 TOOLBELT 工具带 | `src/data/portfolio.js` | `toolchain` 数组 |
| 底部社交链接（小红书/B站等） | `src/data/portfolio.js` | `socials` 数组，加一行 `{ label: 'BILIBILI', href: '你的链接' }` |
| 导航栏菜单文字 | `src/data/portfolio.js` | `navItems` 数组（一般不用动） |

### 新增一件 LAB 作品
只往 `src/data/portfolio.js` 的 `works` 数组末尾追加一项，`id` 按 `01`、`02`、`03`… 顺写，截图放 `public/images/` 并压缩成 WebP（推荐，体积小 30–40%）后用 `./images/xxx.webp` 引用：

```js
{
  id: '03',
  kind: 'external', // 站内作品用 'site'，外链作品用 'external'
  title: 'PROJECT TITLE',
  titleCn: '中文副标题',
  category: 'PERSONAL / SELF-PROJECT',
  year: '2026',
  image: './images/xxx.webp',
  ui: true, // 网页截图加这一行，保持平滑显示；像素画不要加
  span: 'third', // third=三列一排（当前常用）；half=半行；wide/tall/full 也可
  desc: '如实写清楚做了什么、自己负责哪部分。',
  tags: ['标签 A', '标签 B'],
  // external 可选：quizUrl / liveUrl / repoUrl，会显示为弹窗里的外链按钮
}
```

**「未解锁存档」会自动排在最后**，不用手动加：编号自动顺延到下一位；最后一行若正好空出半行（6 列）就补半行，其余情况独占整行收尾（当前 3 张三列作品 + 存档整行）。想改它的文案，编辑 `lockedSave` 即可；想临时不显示，把 `labWorks` 改回 `works` 导出。

### 想改颜色、字号或字体？
- 主题色变量在 `src/styles/base.css` 顶部的 `:root`（如克莱因蓝、文字色）。
- 英文字体（Space Grotesk / JetBrains Mono，OFL 授权）已本地自托管在 `src/assets/fonts/`，@font-face 写在 `src/styles/fonts.css`，不依赖 Google Fonts 外链。
- 首帧品牌兜底在 `public/boot.css` 与 `index.html` 的 `#boot`，只在 App JS 到达前显示，React 挂载后会自动替换。
- 首屏样式去 `src/styles/hero.css`，卡片/作品样式去 `src/styles/works.css`，手机端适配去 `src/styles/responsive.css`。

---

## 2. 图片怎么换、换多大？

所有网页图片放在 **`public/images/`**，在代码里用 **`./images/文件名`** 引用。

| 文件 | 用途 | 建议规格 |
|---|---|---|
| `public/images/portrait.png` | 关于我肖像 + 皮肤粒子采样 | 竖图（当前 1000×1200），控制在 200KB 内 |
| `public/images/skin.png` / `cape.png` | 3D 人物皮肤与披风贴图 | Minecraft 原版皮肤尺寸（如 64×64），不要放大，保持像素锐利 |
| `public/images/site-preview.webp` | 实验室第 1 张网站截图 | 1152×648 左右的 WebP，控制在 170KB 内 |
| `public/images/reviewhub-preview.webp` | 实验室第 2 张 C 语言刷题站截图（深色模式） | 1280×720 左右的 WebP，控制在 60KB 内 |
| `public/images/reviewhub-nav-preview.webp` | 实验室第 3 张导航站首页截图（深色模式） | 1440×900 左右的 WebP，控制在 70KB 内 |

**换网站截图的方法**：截一张首屏图，用浏览器 Canvas 或在线工具导出 WebP（质量 75–82），覆盖 `public/images/site-preview.webp` 即可（文件名不变就不用改代码）。

> 红线：不要把手机原图（动辄 3–5MB 的 PNG/HEIC）直接扔进 `public/images/`。先压成 JPG/WebP，否则首页加载会很慢。

---

## 3. 改完之后怎么让线上网站更新？

只要仓库已经推上 GitHub 并开好了 Pages（Source 为 `GitHub Actions`）：

```bash
# 在项目根目录执行（Git Bash 或 PowerShell 均可）
git add -A
git commit -m "update: 简要写一句改了什么"
git push
```

- `git push` 后打开 GitHub 仓库的 **Actions** 标签页，能看到一条正在跑的部署任务。
- 约 1–2 分钟变成绿色对勾 ✓ 后，访问 `https://woteteow.github.io/` 强制刷新（`Ctrl + F5`）即可看到新内容。
- 如果变红叉 ✗：点进去看报错日志。最常见原因是 `package.json` 和 `package-lock.json` 不同步（本地改过依赖后忘了运行 `npm install` 生成新 lock 文件并一起提交）。

---

## 4. 常见问题排查（Troubleshooting）

| 现象 | 原因与解法 |
|---|---|
| 网页打开一片空白，控制台报 404 找 `assets/xxx.js` | `vite.config.js` 的 `base` 被改成了别的绝对路径。保持 `base: './'` 即可兼容任意仓库路径。 |
| 图片不显示 | 检查引用路径是不是 `./images/xxx`（不要写成 `/images/xxx` 配子路径仓库），并确认图片真的在 `public/images/` 里。 |
| 首屏 `Te_TTET` 背景镂空字不见了或盖出一块黑方块 | `ShapeWavesFallback.jsx` 中缓存字形的 `cutoutCanvas` 必须保持**透明底（`clearRect`）**，只画背景色的字形；切勿整张画布填底色再画同色字。 |
| 滚动明显卡顿、出现长任务 | 排查是否在 Canvas 循环里对复杂多子路径频繁调用 `closePath()`（改用不闭合子路径让 `fill()` 自动闭合）；检查新增画布是否做了离屏 `IntersectionObserver` 暂停。 |
| 电脑没有 WebGPU 跑的是哪个背景？ | 自动走 `ShapeWavesFallback.jsx`（Canvas 2D 版）。这是刻意设计的双保险，改涟漪参数时注意同步两个文件。 |
| `git push` 被拒绝（non-fast-forward / rejected） | 远程仓库里有本地没有的提交（例如你在 GitHub 网页上直接点了「Create a README」或改了文件）。先 `git pull origin main --rebase` 合并远程改动，解决冲突后再 `git push`。 |

---

## 5. 本机私人文件与 Git 边界

以下文件/目录已写进 `.gitignore`，**永远不会**被传上 GitHub：
- `node_modules/`（第三方依赖，别人拿到代码自己跑 `npm install` 即可）
- `dist/`（本地打包产物，线上由 GitHub Actions 自动构建）
- `.workbuddy/`（本地 AI 助手会话日志）
- `assets-backup/`（你本机留存的废弃示意图和早期生成脚本备份，只存在你自己电脑上）

git 提交邮箱配置在当前仓库的 `.git/config`（仓库级，不影响你电脑其他项目），使用的是 GitHub 隐私邮箱，不会暴露你的 163 邮箱在提交记录里。
