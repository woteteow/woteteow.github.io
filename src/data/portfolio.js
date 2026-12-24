/**
 * 作品集内容配置 —— 「新玩家实验室」版
 * 原则：不写没发生过的资历、奖项和客户项目。
 * 后续要换成你自己的真实信息，只需改下面注释标出的字段即可。
 */

export const profile = {
  name: 'TE_TTET',
  nameCn: '',
  role: '业余爱好者 / 自学中',
  roleEn: 'HOBBYIST & SELF-TAUGHT',
  heroBadge: 'PLAYER ONLINE · 在读自学中',
  location: '广州 / GUANGZHOU',
  availability: 'LEARNING · MAKING · SHARING',
  statusCn: '在读 · 自学创作中',
  email: 'te_ttet_work@163.com',
  github: 'https://github.com/woteteow',
  // 微信号未确认前留空：留空时联系面板会改显示「写信给我」邮件直达按钮
  wechat: '',
  intro: [
    '我是一名专注于生成式创作的个人整体，目前正致力在AI影像建设与个人媒体创作中。对于我来说AI是个挺拔有力的助手，但有时仍爱好自己手动来创作一些新的东西呢..',
  ],
  now: '2026.12 · 刚搭完这个个人网站，正在慢慢把它改成自己喜欢的样子。',
  stats: [
    { value: 'LV.18', suffix: '', label: 'PLAYER LEVEL', labelCn: '新玩家等级' },
    { value: '在读', suffix: '', label: 'STATUS', labelCn: '当前身份' },
    { value: '自学', suffix: '', label: 'GROWTH MODE', labelCn: '成长方式' },
    { value: '∞', suffix: '', label: 'CURIOSITY', labelCn: '好奇心储量' },
  ],
  // 成长存档：写真实发生过的小节点即可，年份可按实际调整
  timeline: [
    {
      period: '2026 · NOW',
      title: '搭起了这个个人网站',
      desc: '在 AI 协作下从零跑通 React + Three.js：把 Minecraft 皮肤做成 3D 模型，加上波场涟漪和滚动动效，再一点点调到满意。',
    },
    {
      period: 'ONGOING',
      title: '自学 AI 影像，也保留手动创作',
      desc: '用即梦生图、剪映剪片段，也开着 Blender 和 Mine-imator 慢慢啃 3D 体素。不追求一步到位，更享受边做边弄懂的过程。',
    },
    {
      period: 'EARLIER',
      title: '入坑像素与体素世界',
      desc: '因为 Minecraft 喜欢上方块堆叠出来的秩序感，这份偏爱后来也变成了配色、字体和整个网站的视觉底色。',
    },
  ],
}

// 实验室记录：只放真正自己做的、也敢公开的作品。
// 以后新增 LAB 项目，只往这个数组追加一项即可；「未解锁存档」会自动追加到最后，编号也会自动顺延。
export const works = [
  {
    id: '01',
    kind: 'site',
    title: 'MY OWN WEBSITE',
    titleCn: '个人网站 · 目前敢拿出来的第一件作品',
    category: 'WEB / SELF-PROJECT',
    year: '2026',
    image: './images/site-preview.jpg',
    span: 'third',
    desc: '你正在看的这个网站，就是目前做出来、也敢直接给你看的东西。在 AI 协助下从零搭起 React + Three.js + GSAP：把 Minecraft 皮肤做成首屏会转的 3D 人物，做出鼠标碰得到的涟漪方块墙，再把开场和滚动的节奏一遍遍调顺。后面也想把 Blender / Mine-imator 做的东西搬进来。',
    tags: ['React', 'Three.js', 'GSAP', 'AI 协作搭建'],
  },
  {
    id: '02',
    kind: 'external',
    title: 'C QUIZ',
    titleCn: 'C 语言刷题站 · 团队导航站里的练习站',
    category: 'TEAM / STUDENT PROJECT',
    year: '2026',
    image: './images/reviewhub-preview.jpg',
    ui: true,
    span: 'third',
    desc: '在同学自发维护的「暨南大学计科/软工复习资料导航」里，我用 AI 和素材搭出了自己的「C 语言期末刷题网站」：150 道课程练习题、3 套整卷、按题型专项、模拟考试和错题本，导航站首页标注的贡献者是 woteteow。属于学生自发维护的非官方项目，不代表学校或课程教师立场。',
    tags: ['C 语言', '在线刷题', '团队维护', 'GitHub Pages'],
    quizUrl: 'https://jnu-cs2026-reviewhub-team.github.io/jnu-cs2026-reviewhub/C%E8%AF%AD%E8%A8%80/woteteow/%E6%9C%9F%E6%9C%AB%E5%88%B7%E9%A2%98%E7%BD%91%E7%AB%99/quiz/',
    repoUrl: 'https://github.com/jnu-cs2026-reviewhub-team/jnu-cs2026-reviewhub',
  },
  {
    id: '03',
    kind: 'external',
    title: 'REVIEW NAV',
    titleCn: '复习资料导航 · 团队项目的首页 UI 主题',
    category: 'TEAM / UI THEME',
    year: '2026',
    image: './images/reviewhub-nav-preview.jpg',
    ui: true,
    span: 'third',
    desc: '同学自发维护的「暨南大学计科/软工复习资料导航」首页，UI 主题是我参考 React Bits 的视觉方向、借 AI 辅助设计出来的：深色粒子波浪背景、三列资料卡和明暗双主题，页脚标注了 woteteow。导航站整体由团队一起维护，收录 C 语言、高数、线代三套复习资料；属于非官方项目，不代表学校或课程教师立场。',
    tags: ['UI 主题', 'AI 辅助设计', 'React Bits 参考', '明暗双主题'],
    liveUrl: 'https://jnu-cs2026-reviewhub-team.github.io/jnu-cs2026-reviewhub/',
    repoUrl: 'https://github.com/jnu-cs2026-reviewhub-team/jnu-cs2026-reviewhub',
  },
]

// 自动追加在 LAB 末尾的「未解锁存档」：不需要手动维护，
// 编号按真实作品数顺延；若最后一行还空半行就补半行，否则自己独占一整行。
const lockedSave = {
  kind: 'locked',
  title: 'STILL COOKING…',
  titleCn: '其他作品 · 暂时锁在本地文件夹',
  category: 'LOCAL ARCHIVE',
  year: '未解锁',
  unlockHint: 'UNLOCK CONDITION / 练到敢发给朋友看',
  descLines: [
    '说实话，现在自己做的东西还挺粗糙的，自己回看都会忍不住皱眉，所以先不好意思摆出来了。',
    '它们没有被删掉，只是暂时锁在本地文件夹里。等用 Blender、Mine-imator 和即梦慢慢练到满意，会在这里更新第一弹。',
  ],
  tags: ['Blender', 'Mine-imator', '即梦', '剪映'],
}

const SPAN_COLUMNS = { third: 4, tall: 4, half: 6, wide: 8, full: 12 }
const filledInLastRow = works.reduce((sum, w) => sum + (SPAN_COLUMNS[w.span] ?? 6), 0) % 12
const lockedNeedsHalf = (12 - filledInLastRow) % 12 === 6

export const labWorks = [
  ...works,
  {
    ...lockedSave,
    id: String(works.length + 1).padStart(2, '0'),
    span: lockedNeedsHalf ? 'half' : 'full',
  },
]

// 工具箱：分清楚「现在用的」「正在学的」「真心喜欢的」，不冒充专业全栈
export const capabilities = [
  {
    id: '01',
    icon: 'grid',
    level: '日常在用',
    title: '现在的工具箱',
    titleEn: 'CURRENT TOOLKIT',
    desc: '平时真的会打开的家伙事儿：即梦生图找灵感，剪映剪片段，Blender 和 Mine-imator 折腾体素与 3D；做网站和想点子时找 WorkBuddy 搭把手，日常也离不开各种 AI 工具。',
    tags: ['即梦', '剪映', 'Blender', 'Mine-imator', 'WorkBuddy', '部分 AI 工具'],
  },
  {
    id: '02',
    icon: 'spark',
    level: '点亮中',
    title: '正在学的技能',
    titleEn: 'LEARNING RIGHT NOW',
    desc: '正在啃、还没完全吃透的东西。允许自己暂时半吊子，先做出能看的效果，再一点点把细节磨顺。',
    tags: ['Blender 建模', '体素与 3D 动画', 'AI 影像生成', '网页与交互'],
  },
  {
    id: '03',
    icon: 'cube',
    level: '长期热爱',
    title: '审美与兴趣点',
    titleEn: 'TASTE & INTERESTS',
    desc: '不用别人催也会主动去看、去存参考的方向。希望以后做出来的东西里，都藏着这些小小的偏好。',
    tags: ['Minecraft', '体素与像素', '克莱因蓝', '生成式视觉'],
  },
]

// 底部工具带：只列真实在用的工具，网站技术如实标注是协作/摸索中
export const toolchain = [
  '即梦 JIMENG', '剪映 JIANYING', 'BLENDER', 'MINE-IMATOR', 'WORKBUDDY',
  '部分 AI 工具', 'AI 协作搭网站（摸索中）', 'THREE.JS（AI 协作中）',
]

// 只放真实点进去能找到你的主页链接！格式：{ label: '小红书', href: '你的主页链接' }
export const socials = [
  { label: 'GITHUB', href: profile.github },
]

export const navItems = [
  { id: 'hero', num: '01', label: 'HOME' },
  { id: 'profile', num: '02', label: 'PROFILE' },
  { id: 'works', num: '03', label: 'LAB' },
  { id: 'capabilities', num: '04', label: 'TOOLBOX' },
  { id: 'contact', num: '05', label: 'CONTACT' },
]
