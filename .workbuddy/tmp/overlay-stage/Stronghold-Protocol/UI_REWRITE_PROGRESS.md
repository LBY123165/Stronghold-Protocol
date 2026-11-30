# Stronghold Protocol 全站 UI 重写与美化进度文档

> **目标**：以「**旗舰罗德岛战术机能风 (Flagship Rhodes Island Tactical Techwear / PRTS Terminal)**」全面重写并美化全站所有 UI，保留核心交互动线、异形屏与字号缩放契约（`--sp-ui` / `--t`）、`i18n` 与官方贴图主题兼容，并通过全套相关测试与静态检查。
> **更新日期**：2026-11-30

---

## 一、 视觉设计规范（已确立）

- **核心基底**：深邃黑曜石青灰 (`#070a09` → `#0d1311` → `#141d1a` → `#1b2723`) + 毛玻璃磨砂层（`backdrop-filter: blur(14px) saturate(135%)`，必须配对 `-webkit-backdrop-filter`）。
- **边框与立体感**：双层边框 `#25342f` / `#344841`，顶部内高光 `inset 0 1px 0 rgba(255, 255, 255, .07)`，凹陷输入槽 `var(--bevel-well)`，PRTS 角标准星（`.brackets`）。
- **强调色系**：荧光罗德岛薄荷绿 (`#46e0b4` / `#64f7ce` / `#1afbb9`)、战术冰蓝 (`#9ad4ff`)、PRTS 琥珀金 (`#f7a72a` / `#ffca1a`)、高危绯红 (`#ff5858`)。
- **硬性自动化契约**：
  1. **CSS 兼容性**（`test/client-static.test.js`）：严禁 `:has()`、`@container`、`container-type`、`@layer`、原生 `&` 嵌套；`backdrop-filter` 必须配对 `-webkit-backdrop-filter`；`color-mix()` 前必须有普通回退属性；`:focus-visible` 必须独立成规则，不与 `:hover` 用逗号合并。
  2. **字号缩放**（`test/ui/text-scale.test.js`）：严禁在 `theme.css` 之外重定义 `--t:`；可读文字 `font-size` 必须使用 `calc(.XX * var(--t))` 或 `max(calc(.XX * var(--t)), Npx)`（`NOT_SCALED` 与 `NOT_SCALED_FILES` 除外）。
  3. **界面大小缩放**（`test/ui/ui-size.test.js`）：`max(<rem>, <N>px)` 尺寸下限若 `N > 32` 必须写为 `max(<rem>, 32px, calc(Npx * var(--sp-ui, 1)))`；`font-size` 的 `px` 下限绝不加 `--sp-ui`。
  4. **测试运行方式**：Windows 沙盒下运行 `node --test` 需加 `--test-isolation=none` 避免 `spawn EPERM`。

---

## 二、 各模块完成进度

### 1. 核心设计系统与基础组件（已完成 ✅）
- `public/css/theme.css`：重写设计令牌、PRTS 双尺度网格与暗色渐变背景、启动加载态、横屏提示。
- `public/css/components.css`：重写 `.btn`、`.panel`、`.modal`、`.tooltip`、`.pbar`、`.tabs`、`.spinner`、`.avatar`、`.pbanner`、`.rdialog`、`.ping`、`.field`、`.toast`、`.conn-banner`、`.emergency-banner`、`.topbar`、`.plugpanel`、`.verpick`、`.vervote`、`.combo`、`.settings-modal` 等。
- `public/css/devices.css`：更新 `.fsbtn` 与 `.set-fit__step` 样式，完整保留安全区与触控热区契约。
- **验证**：`test/ui/ui-size.test.js` 已通过（11/11）。

### 2. `/admin` 运维后台与 `/studio` 插件工作台（已完成 ✅）
- `public/admin/index.html`、`public/admin/admin.css`：重写为 PRTS 舰桥服务器监控与运维中枢，保留全部 87 个 DOM `id`。
- `public/studio/studio.css`、`public/studio/console.css`：重写为罗德岛 PRTS 插件工程工作台与战斗测试台（未改动 HTML 中的 `<script type="importmap">`，CSP 哈希保持 100% 一致）。
- **验证**：`test/admin.test.js` (13/13)、`test/admin-accounts.test.js` (9/9)、`test/admin-announcements.test.js` (6/6)、`test/admin-operators.test.js` (4/4)、`test/plugins/csp.test.js`、`test/studio/studio.test.js`（除 Windows 沙盒 `symlink EPERM` 外）全部通过。

### 3. 周边浮层与扩展系统 UI（已完成 ✅）
- `public/css/announcements.css`：PRTS 情报公报与紧急通知阅读器。
- `public/css/asset-cache.css`：PRTS 终端资源同步中心。
- `public/css/match-chat.css`：悬浮战术通讯终端。
- `public/css/takeover.css`：断线接管投票横幅与多席位切换器。
- `public/css/emotes.css`：局内战术交流宫格面板与表情气泡（保持触控热区几何尺寸）。
- `public/css/ui-theme.css`：美化顶部 `.theme-page` / `.theme-card*` 主题选择器卡片，完整保留第 180 行起所有 `html[data-sp-*]` 贴图映射规则。
- `public/css/official-ui.css`：修复 27 处裸 `.XXrem` 字号为 `calc(.XX * var(--t))`，补充 `color-mix()` 回退与 `:focus-visible` 拆分。
- **验证**：`ui-size.test.js`、`text-scale.test.js`、`emotes.test.js`、`announcements-ui.test.js`、`urgent-announcements-ui.test.js`、`match-chat.test.js`、`takeover-vote.test.js`、`themes.test.js`、`issue963-theme-plates.test.js`、`round78-ui.test.js`、`round83-ui.test.js`、`client-static.test.js`（multi-device）全部 0 失败。

### 4. 对局准备与战斗全链路 UI（已完成 ✅）
- **已完成 ✅**：
  - `public/css/screens/briefing.css`（开局简报 + `StepHeader`）
  - `public/css/screens/draft.css`（策略轮选 + `本局信息` 弹窗）
  - `public/css/screens/protocol-boot.css`（协议启动过场 + 轮到你选横幅）
  - `public/css/screens/result.css`（结算总览）
  - `public/css/screens/settle.css`（结算雷达/个人战报/同盟）
  - `public/css/screens/boss-plates.css`（最终攻势/隐秘核心/结局过场）
  - `public/css/screens/match-popups.css`（回合/阶段弹窗）
  - `public/css/screens/bond.css`（羁绊圆盘、羁绊条与羁绊详情弹窗）
  - `public/css/screens/game-shop.css`（底部商店栏与合成奖励）
  - `public/css/screens/game-shop-canvas.css`（WebGL 商店宿主与角标）
  - `public/css/screens/game-reghud.css`（规程商店与官方 Prefab HUD）
  - `public/css/screens/game-panels.css`（详情面板、敌人抽屉、机变选择、装备替换、4v4 对阵总览 `.duel-*` 与规程暂存 `.stash-panel`）
  - `public/css/screens/game.css`（局内主 HUD 全量重皮：顶栏 `.gtop` 中栏/两侧/按钮与面板、`.pausebtn`、`.otwarn`、`.readybtn`、队伍面板 `.team__*`（行信息条、状态框、席位标、同盟速查浮层）、特效栏 `.effect`、角落 `.gm__gear`、战斗统计 `.combat-metrics`（玻璃层 + 凹陷分组按钮）、通讯轮盘 `.ewheel`、播报 `.ticker`、局内提示 `.chud`/`.vswitch`/`.dpbox`/`.ldmg`/`.gm__watching`/`.gm__dead`、设置表单 `.set-*`（滑杆/开关/分段器/按键卡）、暂停与离开浮层、规程指令 `.band-command`。
    **做法**：只换「表皮」——所有选择器、尺寸（rem）、`@media` 顺序、`@keyframes` 名与官方贴图钩子（`.has-sprite` / `--chk-sprite` / `.pf__n` / `.team__frame`）逐条保留，仅把平涂 `rgba()` 换成 `theme.css` 令牌（`--bg-glass-*` 玻璃层、`--line/--line-2` 双线、`--bevel-top/--bevel-well` 立体高光、薄荷/冰蓝/琥珀强调、数字一律 `--font-num` + `tabular-nums`），并给顶栏平台、警报条、待命按钮、特效格、统计卡补上切角与角标。

### 4.1 本轮顺带修掉的三个「契约回归」（非视觉问题，均为改写造成的纯格式破坏）✅
1. `game-shop.css`：改写把 `.shopbar-tab` 的 `border-top` 从 `--mint-700` 改成 `--mint-600`，且把 `box-shadow` 排到了边框之后，`test/ui/issue5-fold-camera.test.js` 与 `test/ui/playtest5-ui.test.js` 的 `HUD_REM` 文本镜像断言失败（该断言要求边框是规则最后一条声明）。已改回 `--mint-700` 并把 `box-shadow` 前置、`}` 收在同一行。
2. `lobby.css`：`.pcard.is-on` 由单行改写为多行，`test/ui/ui-leftovers-3533.test.js` 的单行正则失配；已把 `transform: translateX(-.44rem);` 放回首行（数值未变）。
3. `public/js/screens/lobby.js`：侵略模式新增的 `...extra` 插在 `plugins` 展开之后，破坏了 `test/ui/ai-picks-last.test.js`（#995）对「`plugins` 是 `room.create` 最后一个键」的镜像；已把 `...extra` 前移到 `plugins` 之前（语义不变：`plugins` 仍优先）。

### 5. 大厅前链路八大界面 UI（已完成 ✅）
- 涉及文件：`title.css`、`lobby.css`、`room.css`、`sweep.css`、`stats.css`、`guide.css`、`loadout.css`、`diy-check.css`。
- 其中 6 个由子代理 `pregame-screens-ui` 完成；`loadout.css`（干员调配 / 干员持有 / 自选编队 / 皮肤选择器）与 `diy-check.css`（选择自编）本轮由子代理 `loadout-ui` 补齐——统一改用主题令牌的表面层、双层边框、凹陷输入槽与薄荷选中态，卡片 hover 抬起 2px，`loadout.css` 中所有由 JS 测得的几何变量（`--q` / `--qg` / `--art` / `--cols` / `--fly-*`）与断点顺序保持不变。

---

## 三、 本轮验收结果与剩余事项

### 已通过 ✅（2026-11-30）
| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| 全量 UI 套件 | `node --test --test-concurrency=8 $(ls test/ui/*.test.js)` | 2041 tests / **0 fail** / 77 skipped（浏览器 E2E 未开） |
| 尺寸与字号契约 | `node --test --test-concurrency=2 test/ui/ui-size.test.js test/ui/text-scale.test.js` | 23 / 23 |
| CSS 兼容性（multi-device） | `node --test --test-name-pattern="multi-device" test/client-static.test.js` | 8 / 8 |
| 文档一致性 | `node --test test/docs-consistency.test.js test/docs-paths.test.js` | 32 / 32 |
| ESLint | `node ./node_modules/eslint/bin/eslint.js public/js/main.js public/js/screens/lobby.js` | 0 error（1 条既有 `main.js` 无用 disable 警告） |
| 类型检查 | `node ./node_modules/typescript/bin/tsc -p jsconfig.json --noEmit` | 通过 |

> **跑法注意（本机 Node 22.22）**：`--test-isolation=none` 在这个 Node 版本上会报 `bad option`；`node --test test/ui/`（传目录）会报 `MODULE_NOT_FOUND`。请用显式文件列表 + 限并发：`node --test --test-concurrency=8 $(ls test/ui/*.test.js | tr '\n' ' ')`。不限并发（默认 = 核数）会在数百个子测试后假死。

### 剩余可选事项 ⏳
1. **浏览器真实渲染核验**：`SP_E2E=1`（UI）、`SP_REAL_E2E=1`（真实对局，需本机素材）、`RENDER_E2E=1`、`SIM_E2E=1`。本轮未跑——环境无 Chrome 驱动与完整 `public/assets`（缺 19 个上游新增干员的 Spine 模型，属上游同源缺陷）。
2. **`ui-theme.css` 的官方贴图映射区**：徽标/贴图槽位仍按上游规则，若日后拿到素材包，可再按 `html[data-sp-*]` 补一轮槽位美化。
3. **跨端目视复核**：建议在 1920×1080 / 1280×720 / 844×390（手机横屏）/ 756×366 四档各截一张局内 HUD 图，确认 `.combat-metrics` 与 `.gtop` 中栏不互相压叠（尺寸均由测试锁定，此处只核观感）。
