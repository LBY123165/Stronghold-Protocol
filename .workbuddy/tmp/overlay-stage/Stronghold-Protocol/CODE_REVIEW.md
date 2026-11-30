# Stronghold-Protocol 全仓代码审查与修复报告

- **审查日期**：2026-11-30（Asia/Shanghai）
- **当前分支**：`capacity-0.4.1`（基线提交 `2fdc967b`，并入上游 `4c623070` v0.4.0 / 0.4.1 预发布 + 20 人容量层扩展）
- **处理约定**：
  1. **不触碰工作区未提交的「侵略模式 / 4v4 出怪方」改动**（完整保留原样，全部问题列于第三节供后续开发对照）；
  2. **修复已提交代码中的真实功能缺陷**，并将合并后与分支既有决定冲突的契约测试对齐验证；
  3. **本地环境/素材缺口**单独归类说明处理命令，不污染源码。

---

## 一、已提交代码中的功能缺陷（已修复）

### 1. 默认「盟约」与非对应主题下，机变选牌及教鞭弹窗倒计时完全消失
- **位置**：`public/js/ui/choiceOverlay.js`（`ChoiceView` 头部倒计时渲染）
- **现象与影响**：在默认「盟约」界面（`ac_n_initial`，`pfPack` 为 `null`）以及不含 `panel_countdown_effect_choose` 预制体的主题（如「可露希尔」）下，所有多人机变阶段（`SP_DRAFT`）和「教鞭」个人悬赏弹窗（`personalChoice`）右上角的倒计时器完全不渲染，玩家看不到剩余决策秒数；在「乌萨斯齐心团」主题下也误用了默认 `panel_countdown` 而非专用的 `panel_countdown_effect_choose`。
- **根因**：`2fdc967b` 合并上游 v0.4.0 预制体 HUD 时，误删了 `<Countdown>` 回退分支与 `prefabKey="panel_countdown_effect_choose"` 参数，无条件渲染 `<RegDeadlineCountdown pack={pfPack} />`，而 `RegCountdown` 在 `!prefab` 时直接返回 `null`。
- **修复**：恢复三元回退逻辑——当 `pfPack?.doc?.prefabs?.panel_countdown_effect_choose` 存在时渲染 `<RegDeadlineCountdown ... prefabKey="panel_countdown_effect_choose" />`，否则回退渲染通用 `<Countdown ... size="md" />`。

### 2. 商店干员卡片内将 `//` 注释直接渲染为可见 DOM 文本
- **位置**：`public/js/ui/shopBar.js`（`ChessCard` 模板字面量内）
- **现象与影响**：局内商店每一张干员卡片按钮（`<button class="scard">`）内部都把 3 行 JS 注释原文（`// the shop card keeps the operator's own portrait ... 「商店还是用原皮的」`）作为真实 DOM 文本节点渲染进页面，同时污染无障碍读屏文本并触发 `tools/i18n.mjs` 未包裹中文字符串报错。
- **根因**：在 `htm` 的 `` html`...` `` 模板字面量内部写了 JS 的 `//` 注释语法，`htm` 会将其解析为普通 HTML 文本节点。
- **修复**：将该段说明注释移至 `const card = html` 之前作为标准 JS 注释保留。

### 3. 结算阶段 `MatchSettle.settle` 在简略联防计划对象下抛 `TypeError`
- **位置**：`server/match/match/settle.js`、`server/match/unite.js`
- **现象与影响**：当调用方传入不含 `history` 或 `usedHelpers` 数组字段的单轮/简略 `plan` 对象时，`[...plan.history, uniteResult]` 与 `[...plan.usedHelpers, ...plan.helpers]` 直接抛出 `TypeError: plan.history is not iterable`，导致结算中断（触发 `test/match/avatar-badges.test.js` 崩溃）。
- **修复**：对 `plan.history`、`plan.usedHelpers`、`plan.helpers`、`plan.leakers` 以及 `unite.js` 中的 `plan.notReentered`、`plan.leaked` 统一补充空可迭代回退（`|| []`）。

### 4. 分组装备池 `Match.itemPool` 缺少 setter 且无装备池（`null`）时多处空指针崩溃
- **位置**：`server/match/Match.js`、`server/match/player/acquire.js`、`server/match/match/views.js`、`server/match/match/offers.js`、`server/match/match/spDraft.js`
- **现象与影响**：
  1. 分支将单池 `Match.itemPool` 改为读取 `this.poolGroups[0]?.itemPool` 的只读 getter，未提供对应 setter，导致外部置空或替换兼容池时抛 `TypeError: Cannot set property itemPool of #<Match> which has only a getter`；且 `itemPoolFor` 使用 `|| this.itemPool`，在某组显式置 `null` 时会错误串读第 0 组库存。
  2. 当对局无装备池（`itemPool === null`）时，`acquireItem`、`upgradeItem`、`pushItemOffer`、`_offerAvailable`、`spCardAvailable`、`rollItemId`、`publicView` 直接调用 `.canGain()` / `.left()` 会抛空指针异常，违反了“无装备池时不合成且不抛错”的容错契约（`test/match/item-fusion.test.js`）。
- **修复**：为 `Match.itemPool` 补齐 `set itemPool(value)`，修正 `itemPoolFor` 组查找判断，并在装备获取、升阶、悬赏/插件窗口、机变选牌和公共视图中补齐 `stock == null` 空安全保护。

---

## 二、合并后协议扩展与分支规则契约冲突（已对齐修复）

### 1. 紧凑协议（Wire v1）未登记上游 v0.4.0 / 0.4.1 新增消息与字段
- **位置**：`test/wire-codec.test.js`
- **根因**：分支冻结了已发布的 Wire v1 数字目录指纹与字节语料哈希，新消息与新可选字段按协议规范走 JSON 回退位或 v1 扩展槽；但合并上游 v0.4.0 / 0.4.1 后未在契约表中声明新增项：
  - 新增 S2C 消息：`m.peek`、`p2p.config`、`p2p.frame`、`p2p.signal`；
  - 新增 C2S 消息：`p2p.enable`、`p2p.signal`、`p2p.ready`、`plugins.preview`、`g.bondGroup`、`g.diyBring`、`g.command`、`g.commandChoice`、`g.peek`；
  - 新增 C2S 扩展字段：`room.create.modeId`、`room.create.plugins`、`b.progress.ops`；
  - 新增阶段枚举字面量透传：`CUSTOM_CHECK`（规程选择自编）；
  - 新增 `m.public` 扩展字段：`leaderTop`（领袖伤害榜已向盟约全版本开放）、`version`、`bondDraw`、`bondChoice`、`diyCheck`、`offers`、`takeoverVote`、`takeoverPending`，以及玩家公开视图的 `winStreak` / `winStreakLevel` / `bossDamageLevel` / `skins` / `aiTakeoverRound` 与盟约项 `effectId`（原 `broadcast` 捕获了 `noPublicExtensions` 断言异常，表现为 20 人最终攻势/隐秘核心测试未记录到对应阶段）。
- **修复**：在不改动 Wire v1 冻结目录指纹（`ea41ddd2...`）与语料哈希（`7e229a46...`）的前提下，补齐上述 JSON 回退与 v1 扩展白名单及 `CUSTOM_CHECK` 往返断言。

### 2. 开局策略轮选（`BAND_DRAFT`）中“手动真人优先（D004）”与“早退席位补选外勤医疗”交互契约
- **位置**：`test/match/ai-picks-last.test.js`、`test/match/connection.test.js`、`test/match/group-drafts.test.js`、`test/ui/bandDraft.test.js`
- **根因**：
  - 上游 v0.4.0 让开局策略轮选前/轮选中退出的席位保留在轮选队列中，由 AI 以 `0 ms` 延迟为其补选「Touch」（外勤医疗全队生效）或非歌利亚策略并保持 `0 LP`；
  - 本分支 D004 规定组内在线手动真人永远排在自动席位（AI、托管、断线、已退出）之前，确保早退席位不会抢走在线真人想选的策略，待组内真人选完后早退席位立即 `0 ms` 自动补选，且全员退出的分组在 `0 ms` 内自动完成，绝不阻塞其他存活分组。
  - 合并后两侧旧测试分别假设“退出席位从 `order` 删除”或“退出席位排在在场真人之前立即选牌”，因而双双失败。
- **修复**：统一验证 D004 + 早退补选组合契约（在线手动真人优先选牌 → 早退席位 `0 ms` 补选非重复策略且保持 `0 LP` → 全退分组 `0 ms` 完成且不阻塞并行组）。

### 3. 默认房间容量守卫快照、版本号与立绘分支决定对齐
- **位置**：`test/fixtures/versions-default-guard.json`、`test/admin.test.js`、`test/ui/lobby-hub.test.js`、`test/ui/picture-skins.test.js`、`test/ui/seat-art.test.js`
- **修复内容**：
  - `test/fixtures/versions-default-guard.json`：合并时误写成 8 席，已按分支决定 **D034**（默认房间回到 4 席，最高仍可切 20 席）更新为 `capacity: 4` 及 4 个初始席位；
  - `test/admin.test.js`：`/api/admin/overview` 版本断言由硬编码 `'0.3.3'` 改为引用 `APP_VERSION`（当前 `0.4.0`）；
  - `test/ui/lobby-hub.test.js`：匹配源码中分支新增的 `capacity` / `onCapacity` 属性与 `room.create` 容量参数（D034）；
  - `test/ui/picture-skins.test.js`、`test/ui/seat-art.test.js`：对齐分支 2026-10-28 决定（商店卡 `ownerId={null}` 与等候室席位卡固定使用干员默认立绘，避免方图皮肤在多席位窄卡中拉伸变形）。

### 4. 分支开发文档基线表存在新旧混排（文档提示）
- **位置**：`docs/development/README.md`
- **说明**：第 28 行导语已更新为 `2026-11-30`、`capacity-0.4.1` 并入 `4c623070`，但下方状态表格仍停留在旧的 `v0.2.4` / `bc50cac` 记录。建议在下次整理分支开发记录时同步刷新该表格。

---

## 三、未提交「侵略模式 / 4v4 出怪方」完整问题清单（按要求原样保留未改）

工作区当前有 13 个已修改跟踪文件（含侵略模式改动）和 21 个未跟踪代码/样式文件 + `uploads/` 目录。经逐文件审查，**侵略模式当前完全无法运行**，具体阻断项如下：

### 1. 协议层直接拦截，点击大厅与房间按钮立即报错（阻断级）
- **大厅「选择侵略阵营」弹窗两个按钮均失败**：`public/js/screens/lobby.js:985-986` 调用 `room.create` 传入 `{ monsterOnly: true }` 或 `{ monsterOnly: false }`，但 `shared/protocol.js` 的 `C2S['room.create']` 未声明 `monsterOnly` 字段，服务端 `validateC2S` 会直接以 `BAD_MSG` 拒绝创建房间。
- **等候室「换到此位」按钮必然失败**：`public/js/screens/room.js:362,911` 发送 `net.request('room.moveCamp', { seat: idx })`，虽然 `server/lobby.js:962` 写了 `case 'room.moveCamp'`，但 `shared/protocol.js` 的 `C2S` 根本未注册 `'room.moveCamp'`，`server/net.js` 在进入 `lobby.onMessage` 前就会以 `BAD_MSG` 拦截。
- **普通 8 人房误出阵营标签与换位按钮**：`public/js/screens/room.js:353,362` 仅用 `facts.seats.length === 8` 判断是否显示 `· 防守方 / · 出怪方` 和 `换到此位`，没有检查房间是否为侵略模式，导致所有普通 8 人合作房都会误显示侵略阵营 UI。
- **「防守方（盟约阵营）」逻辑空置**：`server/lobby.js:1107,1159` 在 `monsterOnly: false` 时仅仅把普通合作房容量强制设为 8，没有与任何出怪方房间建立配对或读取 `WAVE_BUS_KEY` / `BRIDGE_FILE`。

### 2. 服务端开战与指挥技能必崩（阻断级）
- **`monsterUnits.js` 规则表为空桩导致开战必抛 `TypeError`**：`server/match/monsterUnits.js:1-12` 中 `const rules = { bonds: {}, effects: {} };` 是残缺空桩，缺少 `rules.spawnInterval`、`rules.baseCountByTier`、`rules.baseCountByStar`、`rules.special.statMultipliers`、`rules.special.coinsByTier`。当 `monsterOnly === true` 进入 `startCombat()` → `_monsterWaveFromBoards()` → `waveFromLineup()` → `sizeMonsterLineup()` 时，执行 `rules.baseCountByTier[record?.tier]?.[star] ?? rules.baseCountByStar[star]` 会立即抛出 `TypeError: Cannot read properties of undefined`。
- **`combat.js` 顶部用空函数遮蔽了真实计算**：`server/match/match/combat.js:16-18` 定义了 `const sizeMonsterLineup = (l) => l; const scaleInvasionRound = (s) => s || {}; const boostInvasionStats = (_ps, s) => s || {};`，导致 `_monsterLineup` 和 `_baseMonsterSpawns` 中的数量计算、属性加成、回合缩放全部失效（`p.count` 为 `undefined`）。
- **`invasionCommands.js` 调用不存在的方法必崩**：`server/match/invasionCommands.js:64` 在扣费后调用 `player.m._publishMonsterLineup(true)`，但 `Match` 及其所有混入模块上均不存在 `_publishMonsterLineup` 方法，使用侵略指挥技能会直接抛 `TypeError`。
- **`monsterBonuses.js` 回合缩放为空桩且加成无人调用**：`invasionRoundScaling` 被写死为 `() => ({ curve: {} })`，且 `invasionDraft`、`grantInvasionBonus` 在整个仓库中没有任何调用入口。
- **缺少怪物棋子、侵略盟约与策略数据**：`data/` 中没有 `mon_main_*`、`mon_minor_*`、`mon_sub_*` 盟约定义，没有怪物 `chess` 卡池记录，也没有任何策略带有 `band.invasionStrategy` 字段。
- **运行时向 `data/` 写入文件违反生成数据边界**：`server/match/monsterWave.js:44,52` 将跨服波次文件写到 `data/invasion-wave.json`，建议改放到忽略目录 `runtime/` 下。

### 3. 战斗模拟层（`server/sim/`）钩子缺失与未接线导出（阻断级）
- **阻挡敌人时必崩**：`server/sim/battle/invasionBondsSub.js:109` 注册了 `battle.on('blocked', ({ enemy }) => battle._observeEnemyStealth(enemy))`，但 `Battle` 上根本不存在 `_observeEnemyStealth` 方法！一旦任何携带激活侵略盟约的敌人被阻挡，模拟会立即抛 `TypeError`。
- **监听了不存在的战斗事件**：`invasionBondsSub.js:55,110` 与 `invasionBondsMinor.js:254` 监听了 `enemyReborn` 和 `enemyStealthChanged`，但整个 `server/sim/` 从未 `emit` 这两个事件，对应盟约效果永远不会触发。
- **大量导出的机制函数未接入伤害/召唤管线**：
  - `invasionBonds.js` 的 `invasionOffspringBonds` 与 `invasionEffects.js` 的 `applyInvasionOffspring` 从未被 `enemies/helpers.js`（`spawnChildren`）调用；
  - `invasionEffects.js` 的 `usesInvasionHighGround`、`invasionHighGroundMultiplier` 从未接入攻击结算；
  - `invasionBondsMain.js` 的 `witchkingVariation`、`tryWitchkingStun`、`invasionBondsMinor.js` 的 `inInvasionCamera`、`invasionBondsSub.js` 的 `invasionDotMultiplier` 均无任何调用方。
- **`mobileAlly.js` 阻挡判定字段类型不匹配**：`server/sim/mobileAlly.js:68` 写的是 `if (!enemy.alive || enemy.blockedBy || enemy.isFlying) continue;`，而在本引擎中 `enemy.blockedBy` 初始化为空数组 `[]`（在 JS 中空数组 `Boolean([]) === true`！），导致该循环永远跳过所有敌人，移动友军接触帧主动触发 `_checkBlock` 的逻辑完全失效（应判断 `enemy.blockedBy?.length`）。

### 4. 客户端未接线孤立文件与工程门禁违规
- **6 个新增 UI 模块与 2 个样式表完全未接入客户端**：
  - `public/js/ui/campTheme.js`、`dragScroll.js`（`loadout.js` 用的是文件内自带的 `useDragScroll`）、`duelPanel.js`、`invasionWordmark.js`、`officialUi.js`、`stashPanel.js`（依赖后端并未输出的 `priv.stash`）；
  - `public/css/invasion-theme.css`、`public/css/official-ui.css`、`public/css/invasion-tone.svg` 均未被 `public/index.html` 或任何模块引入。
- **由未提交侵略模式直接引发的 9 个门禁测试失败**：
  1. `test/i18n.test.js`：`lobby.js` 与 `room.js` 新增中文文案（`侵略模式`、`选择侵略阵营`、`出怪方（侵略阵营）`、`换到此位` 等）未包裹 `t(...)` 且未录入 `public/i18n/*.json`；
  2. `test/i18n-packs.test.js`：`duelPanel.js` 新增 15 条 `t(...)` 词条未补充到 `en.json` / `ja.json` / `ko.json` / `zh-TW.json`；
  3. `test/client-static.test.js`：`public/css/official-ui.css` 使用 `color-mix()` 前缺少回退声明；
  4. `test/ui/text-scale.test.js`：`public/css/official-ui.css` 多处使用裸 `rem` 字号，未接入 `--t` 文字缩放变量；
  5. `test/ui/ai-picks-last.test.js`：`lobby.js` 在 `room.create` 末尾插入 `...extra,` 改变了源码正则行匹配；
  6. `test/package.test.js`、`test/package-llm-gate.test.js`、`test/plugin-package.test.js`（共 4 个用例）：已跟踪文件静态 `import` 了尚未 `git add` 的 `monsterWave.js`、`invasionWave.js`、`invasionCommands.js` 等文件，打包器检测到已发布入口引用了未跟踪文件而拒绝打包；
  7. 工作区根目录存在未忽略的杂项图片目录 `uploads/`（内含两张 `.jpg`），提交前需清理或加入忽略规则。

---

## 四、本地开发机环境与素材状态说明（非代码逻辑 bug）

1. **本机未安装 Python（Windows 应用执行别名返回退出码 `9009`）**：
   - 影响测试：`test/setup-game-dir.test.js`、`test/setup-plugin-fx.test.js`、`test/version-assets.test.js`（测试本地解包器 `tools/extract/*.py`）。
   - 处理：如需使用本地 PC 客户端解包工具或跑这 3 个测试，需安装 Python 3.8+ 并关闭 Windows 设置中的 Microsoft Store `python.exe` 空别名。
2. **本地 `public/assets/` 与 `.cache/` 尚未同步上游 v0.4.0 新增美术/语音资源**：
   - 影响测试：`test/assets.test.js`、`test/assets-diy.test.js`、`test/assets-season-music.test.js`、`test/feedback7-voices.test.js`、`test/audio-pools-data.test.js`（缺少 v0.4.0 新增自选干员如 `char_4244_tocka`、`char_1027_greyy2` 的立绘/Spine、`char_215_mantic` 日配语音，以及 `enemy_2054_smdeer.atlas` 的 `pma: true` 头信息；`.cache` 解包缓存也比提交的 `data/audio-pools.json` 旧）。
   - 处理：在网络可用时执行 `npm run assets`（或 `npm run setup`）拉取/更新 v0.4.0 素材包即可。
3. **宿主终端环境变量 `NODE_USE_ENV_PROXY=1`**：
   - 当前外部运行环境预设了 `NODE_USE_ENV_PROXY=1`，由于 `tools/assets/env-proxy.mjs` 在模块加载时快照进程启动参数，直接继承该变量运行 `test/assets-env-proxy.test.js` 会进入 `already` 分支；清空 `NODE_USE_ENV_PROXY` 后运行该测试已验证全部通过。
4. **`node tools/check-imports.mjs` 提示说明**：
   - `server/sim/nodeData.js` 是专供 Node 端动态加载数据的隔离入口（浏览器从不加载该文件），默认模式（`npm run check:imports` / `npm run ci`）退出码为 `0`，属预期架构设计。

---

## 五、本次修复验证结果

| 验证项 | 结果 |
|---|---|
| 已修复模块与契约测试套件（18 个测试文件，292 个用例） | **292 通过 / 0 失败** |
| 高并发计时敏感套件单跑核验（`wire-pressure`、`robustness`、`script-review`、`versions`、`external-transports`，74 个用例） | **74 通过 / 0 失败** |
| 剥离未提交侵略模式后的干净基线验证（`i18n`、`i18n-packs`、`client-static`、`text-scale`、`package`、`package-llm-gate`、`ui/ai-picks-last`，908 个用例） | **908 通过 / 0 失败** |
| Golden 确定性战斗与阵容全量回归（`npm run golden`） | **全部 291 个场景 100% 匹配（0 偏移）** |
| ESLint 静态检查（修改文件） | **0 错误** |
| TypeScript / JSDoc 全仓类型检查（`npm run typecheck`） | **0 错误（退出码 0）** |
