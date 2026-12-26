# Oblique Strategies · 斜向策略 深夜聆听室牌桌

> *“Trust the card even if its appropriateness is quite unclear.”*  
> **Brian Eno & Peter Schmidt《斜向策略》全五代官方盒装 + 日记拾遗（170 张权威档案）交互式实体典藏牌桌，内置 1980s 日本环境音乐（Kankyō Ongaku）复古磁带机。**

**在线体验：** https://jesse1024.github.io/oblique-strategies/ ｜ 自建服务器：http://113.31.103.136/oblique/

![深夜胡桃木牌桌单抽预览](docs/preview-tabletop.png)

## ✨ 项目特色

1. **全版本权威文字档案核校（共 170 张独立策略卡）**
   - 完整校对并归并 **1975 第 1 版（114 张）**、**1978 第 2 版（129 张）**、**1979 第 3 版（123 张）**、**1996 第 4 版（100 张）**、**2001 第 5 版（107 张，含 *“Gardening, not architecture”* 等第 5 版专属词条）**，以及 **Brian Eno《*A Year With Swollen Appendices*》日记与 1978 笔记本未刊拾遗（17 张）**。
   - 剔除网络常见残缺列表中的 OCR 错字与网友戏仿词条；点击桌上的任意卡牌即可查看该策略在**历代版本中的英文原句差异对照**。
   - 全 170 张卡牌均附**逐条精校中文译文**，顶栏支持一键切换 **「卡面：中英 / 纯英」**。

2. **胡桃木聆听室牌桌场景 & 典藏实体卡面**
   - **沉浸式桌面**：胡桃木边框、铆钉黄铜包角、内嵌墨绿缝线丝绒牌垫、金色星轨声波召唤阵、可调明暗的**黄铜暖光台灯**、**1975 黑金实体卡盒木槽**、冒着热气的**青瓷茶杯**与**桌面灵感手札**。
   - **30 类秘法寓言生成式插画**：七大花色（`声响` / `时间` / `结构` / `偶然` / `身心` / `心智` / `留白`），每张卡以英文原句为唯一种子实时绘制矢量插画（音叉、磁带双轮、星盘沙漏、黄金螺旋、分光三棱镜、命运骰子、水彩莲台、远山明月等），同一句话永远生长出同一幅画。
   - **四阶稀有度与丝滑 GPU 抽卡演出**：按一条策略在五代官方盒装中的留存珍稀度分为 **普通（白金） / 稀有（蓝钻） / 史诗（紫钻） / 传说（橙钻呼吸光）**；抽牌时腾空放大 1.2 倍翻转落桌，伴随高光光柱、冲击波光环、粒子金芒、五声音阶风铃与 3D 鼠标悬停视差。

3. **两种抽卡仪式**
   - **✦ 单抽一张**：点击左侧卡盒或按 `空格` 盲抽一张策略。
   - **❖ 三卡抉择（炉石「发现」模式）**：一次翻开三张卡，凭第一直觉选定最触动当下困境的一张，其余两张自动洗回牌盒。

![三卡抉择（发现模式）](docs/preview-discover.png)

4. **Kankyō Ongaku（1980s 日本环境音乐）复古磁带机**
   - 呼应 Brian Eno 对日本环境音乐浪潮的启发，右上角磁带机精选四位代表人物的 5 首曲目曲单：**吉村弘**（*Water Copy*、*GREEN*）、**芦川聪**（*Still Park - Ensemble*）、**细野晴臣**（*TALKING / 花に水*）、**尾岛由郎**（*Glass Chattering*）。
   - **双模式无缝兼容**：
     - **在线 / GitHub Pages 零配置模式**：未放置本地 `.mp3` 时，磁带机自动启用内置 **Web Audio 生成式环境音乐合成器**，实时演奏对应调式的温暖电钢琴与泛音延音；也支持点击 `+本地曲` 直接载入电脑上的任意音频。
     - **本地原曲试听模式**：本地运行 `npm run fetch:audio` 即可将试听音频下载至本地 `audio/` 目录（已被 `.gitignore` 忽略，不随仓库上传）。

![全卡图鉴检索](docs/preview-gallery.png)

5. **手机端适配（iPhone / Android）**
   - `max-width: 720px` 与大屏桌面互不干扰：顶栏收成三列九宫格控件、卡盒与抽牌按钮上下堆叠、抽到牌自动把卡面滚进屏幕中央。
   - 触控尺寸 44px 起、关闭 hover 粘滞态、输入框 16px 防 iOS 聚焦放大、`viewport-fit=cover` + `env(safe-area-inset-*)` 适配刘海屏和底部横条。
   - 三卡抉择竖排单列，卡宽 66vw 保证读得清；全卡图鉴两列小卡，点开看大图；横屏手机按高度收卡。

---

## 🚀 快速运行与部署

本项目**零第三方 npm 依赖**，纯原生 HTML / CSS / ES6 构建，零外网阻塞请求：

### 方式一：直接双击离线打开
直接用浏览器打开 `index.html` 即可完整使用抽卡、图鉴、音效与生成式环境音乐。

### 方式二：本地服务器运行（推荐）
```bash
# 启动本地服务器（支持 HTTP 206 Range 音频流）→ http://localhost:5173
npm start

# （可选）在本地下载 5 首日本环境音乐 MP3 至 audio/ 目录供个人聆听
npm run fetch:audio

# （可选）从 sources/ 原始档案重新编译生成 data/strategies.js
npm run build:data
```

### 方式三：一键部署到 GitHub Pages
仓库推送到 GitHub 后，在仓库 **Settings → Pages → Build and deployment** 中选择 `Deploy from a branch`（分支选 `main`，目录选 `/ (root)`），无需任何构建步骤即可直接上线访问。

---

## 📂 目录结构

```text
oblique-strategies/
├── index.html             # 深夜胡桃木聆听室牌桌主页面
├── styles.css             # 牌桌场景、典藏卡面与纯 GPU 动画样式
├── app.js                 # 30 类生成式插画、抽卡演出、风铃合成与磁带机逻辑
├── data/
│   ├── strategies.js      # 编译后的 170 张全版本策略与异文数据
│   └── zh.js              # 全 170 张策略精校中文译文
├── sources/               # 原始历史档案（rtqe.net 第 1–4 版及日记拾遗、2001 第 5 版数字化 YAML）
├── tools/
│   ├── build-data.mjs     # 档案清洗、异文归并与数据生成脚本
│   ├── serve.mjs          # 支持 HTTP Range 的零依赖本地预览服务器
│   └── fetch-audio.mjs    # 本地可选环境音乐获取脚本
├── audio/                 # 本地音频目录（*.mp3 已加入 .gitignore）
└── docs/                  # README 预览截图
```

---

## 📜 版权与开源协议

- **代码、界面与生成式插画/音频引擎**：基于 [MIT License](LICENSE) 开源。
- **卡牌原文（Oblique Strategies Texts）**：英文策略原句版权归 **© 1975–2001 Brian Eno & Peter Schmidt** 所有，本项目依据公开学术档案（Gregory Taylor `rtqe.net` 等）整理仅作文化研究、教育与个人创作参考。如需收藏官方实体黑盒卡牌，请前往官方商店 [enoshop.co.uk](https://www.enoshop.co.uk)。
