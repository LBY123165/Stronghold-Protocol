# 交接记录 · 上游 v0.4.1 本地扩展重做（2026-12-01）

> 承上：`docs/development/records/2026-11-30-01-upstream-v0.4.1.md`。本文记录 2026-12-01 会话的完整进度、改动、验证与剩余任务，便于下一次继续。
> 分支：`capacity-0.4.1`（基于 `sganggs/dev` 的 0.4.1 纯上游 + 已重做的容量/分组卡池/公告/账号）。**当前所有改动均未提交。**

## 0. 路线与产物

- 路线：**B 路线**——整体采纳上游 0.4.1 基座，再逐块把 `capacity-0.3.3` 的本地扩展「重新接回」主链路（叶子模块合并后多留在库里，缺的是接线）。
- 0.3.3 对照：`git show capacity-0.3.3:<path>`；`git merge-base(capacity-0.3.3, HEAD)` = `463f078f`（= 0.3.3 自身，故**无法用三方合并自动回补**，只能逐文件手工嫁接）。
- 规格/设计/任务产物（SDD 三阶段）：
  - `.codeartsdoer/specs/v041_restore_remain/spec.md`（104 条 EARS，R-5.x）
  - `.codeartsdoer/specs/v041_restore_remain/design.md`（833 行，接线矩阵/接口/四类取用策略/依赖/验证）
  - `.codeartsdoer/specs/v041_restore_remain/tasks.md`（73 子任务 / 11 主任务）
- 临时参照（**未跟踪，勿提交**）：`.codeartsdoer/specs/v041_restore_remain/_ref/`（0.3.3 的 index/routes/lobby/net/websocket/Match/public_assetCache 副本 + `smoke.mjs` 启动冒烟脚本）。

## 1. 总体进度（73 子任务口径）≈ 30%

| 主任务 / 阶段 | 进度 | 说明 |
|---|---|---|
| 1 阶段一·A 素材预缓存 | ~88% | 服务端装配置素材端点、四入口准入闭环、协议/wire 扩展字段、前端 Net 准入、manager 恢复已完成；余前端 UI 面板与紧凑线路（后者属阶段四·B） |
| 2 阶段一·B 带宽应急 | ~55% | 后端整套接线完成、控制器 22/22；`match/emergency-freeze` 6/11、`emergency-network` 0/6 **按用户「先跳过」暂缓** |
| 3 阶段一·C 运维后台 | **100%** | `admin*` 4 套件 32/32 全绿；OneBot 面板已具备（onebot 已接入） |
| 4 阶段二 OneBot 群招募 | **后端 100%** | `test/onebot.test.js` 16/16；前端招募按钮 + i18n 待补（~15%） |
| 5 阶段三·A 断线接管投票 | 0% | 未开始（叶子 `aiTakeover`/`takeover` 在库） |
| 6 阶段三·B 局内/等待聊天 | 0% | 未开始（叶子 `matchChat` 等在库） |
| 7 阶段三·C 大厅房间发现 | 0% | 叶子 `lobbyDiscovery` 已实例化并接 `lobby.watch/quickMatch`；目录前端/容量回退待接线 |
| 8 阶段四·A 皮肤选择 | 0% | 未开始（0.4.1 `checkSkinSelection` 已有基础） |
| 9 阶段四·B 紧凑线路 | ~10% | manager 已恢复；wireCodec/内容寻址未做，`wire-codec` 预先存在 4 项红 |
| 10 阶段五 账号末尾 | 0% | 账号服务端/标题 UI 已有部分基线；记住密码/令牌同步/皮肤云同步未做 |
| 11 阶段六 收尾硬门槛 | 0% | 未做 |

`npm run ci` / `npm run golden` **尚未整体运行**（见 §5 风险）。

## 2. 本会话改动清单（工作区，未提交）

`git diff --stat`：15 文件，+1008 / −26。

- `shared/constants.js`(+12)：补 `AI_LIMIT`/`ASSET_CACHE_REQUIRED`/`SERVER_EMERGENCY`/`ONEBOT_UNAVAILABLE` 及相关文案。
- `shared/protocol.js`(+13)：C2S 增 `lobby.watch`/`lobby.quickMatch`；`room.create/join/spectate` 增 `assetCache` 校验；增 `room.recruit`。
- `public/js/assetCache.js`(+595)：恢复 `createAssetCacheManager`（0.3.3 的 1–595 行）到上游导入部分之前。
- `public/js/net.js`(+29)：四入口注入 `assetCache` 准入报告，`welcome`/`lobby.state` 联动 `setRequirement`；`request()` 拆出 `_request()`。
- `server/index.js`(+89)：日志两段化（`baseLog` + `logRing` + `withLogRing`）；装配 `serverSettings` + `assetCache` + `applySettings`/`warmAssetSummary`；装配 `bandwidthEmergency` 控制器；装配 `adminService`/`adminHandler` + `adminAccounts`；装配 `onebotConfig`/`onebot`；`return` 暴露 `serverSettings/assetCache/bandwidthEmergency/admin/onebot/onebotConfig`；`serverSettings.start()`/`bandwidthEmergency.start()`/`onebot.start()`，`close()` 关闭它们。
- `server/http/routes.js`(+34)：`/api/asset-cache/*` 分派；emergency 闸门（503 + `Retry-After` + `Connection: close`）；`track/abortPublicRequests`；`health?.traffic` 健壮化；早期 `admin(req,res,parts)` 分派。
- `server/http/websocket.js`(+8)：`createSessionStack` 增 `onebot` 传入 `Lobby`；`attachWebSocket` 增 `extraUpgrade`，在 `/ws` 判定前让其认领（`/onebot/ws`）。
- `server/lobby.js`(+135)：`LobbyDiscovery` 实例化；`maxAiPerRoom`/`requireAssetCache`/`emergency`/`getAssetCacheSummary` 字段；`setAiLimit`/`setAssetCachePolicy`/`assetCacheAdmission`/`setEmergency`/`allowEmergencyResume`/`trimBots`；`create/join/spectate` 接入 `assetCacheAdmission`；`welcomeInfo.requireAssetCache`；`case 'lobby.watch'/'lobby.quickMatch'`；**OneBot 招募**：`recruit/recruitAt` 字段、`toState` 输出 `recruit`、构造收 `onebot`、`create` 初始化、`case 'room.recruit'`、`recruitState/refreshRecruitFlags/recruit` 三方法。
- `server/net.js`(+15)：`emergency` 字段、`setEmergency()`（JSON 广播 `m.emergency`）、`congestion()`（当前暂返回 `false` 桩）。
- `server/match/Match.js`(+10)：用 `FreezeScheduler` 包裹 `this.sched`；`emergencyFrozen*`/`_emergencyLeaves`/`_emergencyLostAuthorities` 字段。
- `server/match/match/pause.js`(+76)：移植 0.3.3 的 `setEmergencyFreeze`/`_shiftEmergencyClocks`。
- `server/match/match/platform.js`(+13)：`EMERGENCY_SAFE_TYPES` 分发门控、`setLoadout` 守卫、`onDisconnect`/`onLeave` 冻结期延后结算。
- `server/match/match/setupVote.js`(+1)：`requestSetupReroll` 冻结守卫。
- `server/match/match/views.js`(+2)：`publicView` 冻结期输出 `emergencyFrozen/emergencyFrozenAt/emergencyReason`。
- `test/admin.test.js`(±1)：`json.version.app` 断言 `0.3.3` → `0.4.0`（APP_VERSION）。

## 3. 验证结果（本会话实跑）

- **服务器可启动**：`/healthz` 200、`/api/asset-cache/status` 200（真实目录 20866 文件）。带 `serverSettings/assetCache/bandwidthEmergency/admin/onebot` 全部装配后可启动。
- 通过：
  - `asset-cache-shared` 8/8；`asset-cache-catalog` 14/14；`asset-cache-manager` 31/31
  - `bandwidth-emergency` 22/22
  - `admin` 13/13、`admin-accounts` 9/9、`admin-announcements` 6/6、`admin-operators` 4/4（合计 32/32）
  - `onebot` 16/16（含正向/反向/端到端：后台配置→房间招募→冷却、未配置→`ONEBOT_UNAVAILABLE`、solo 禁招募、反向 `/onebot/ws` 握手/替换/切换）
- 部分／未过：
  - `asset-cache-admission` 11/12（余 1 需紧凑线路协商，属阶段四·B）
  - `match/emergency-freeze` 6/11（余：parallel BAND/SP 的 draft 结构、client COMBAT b.yield、setupVote 定时器、solo 断线、UNITE 多波跳票）
  - `emergency-network` 0/6（net 冻结期分发门控/保留匹配 WebSocket/紧急帧节流/heartbeat 证据/HTTP 流中断等）
  - `wire-codec` 10/14（4 红为**预存合并缺口**：0.4.1 S2C 目录与 `V1_JSON_FALLBACK.s2c` 不一致、0.4.1 的「二十人房/五波 Unite」字段未被 0.3.3 wireSchema 覆盖，属阶段四·B，不是本会话引入）

## 4. 关键决策与结构性发现

1. **1B 剩余按用户「先跳过」暂缓**，先铺功能面（先做了 1C 后台、阶段二 OneBot）。
2. **0.4.1 相对 0.3.3 的结构差异**（决定 1B 收口的难度）：
   - 选秀：0.4.1 为**单序列** `draft/sp`（`{order,idx,picks,turnDeadline,…}`，**无 `groups`**）；0.3.3 为**并行分组**选秀。
   - 联防：0.4.1 为**单波** Unite（`planUnite` 无 `round/skipVotes/skipRemaining`，无 `g.uniteSkipVote`）；0.3.3 为**多波 + 跳票**。
   - 要过 `parallel BAND/SP` 与 `UNITE` 两条测试，需**恢复 0.3.3 的并行分组选秀 + 多波联防跳票**（较大移植，牵动 `unite.js`/`spDraft.js`/`phases.js`/`protocol.js`）。
3. **`b.yield`**：0.4.1 `shared/protocol.js` 的 C2S 没有它（0.3.3 有），导致冻结期 `b.yield` 返回 `BAD_MSG` 而非 `SERVER_EMERGENCY`。`wireSchema` 已有 `[81,'b.yield','c2s',['battleId']]`，仅需补 C2S 条目。
4. **前端 `screens` 归重写对齐**：严禁整文件复制 0.3.3，须在 0.4.1 重构后的文件上增量接线。
5. **`wire-codec` 预存红**不属于本会话，属阶段四·B 的 wire 对齐。

## 5. 风险与未完成事项

- **未提交**：15 文件改动 + `.security/` 未跟踪；遵循约定**未在用户确认前提交**。
- **未跑整体门禁**：`npm run ci`（含 lint/imports/types）、`npm run golden`（golden 零移动需最终核验）尚未执行。本会话改动多数落在开关/新增路径（正常路径逻辑未改），但**未整体验证**，收尾阶段（主任务 11）必须跑并确认 golden 不移动。
- **临时文件**：`.codeartsdoer/specs/v041_restore_remain/_ref/`（0.3.3 副本 + `smoke.mjs`）为临时参照，**不要提交**。
- **`server/net.js` 的 `congestion()` 目前是 `return false` 桩**：自动拥塞检测未生效（接口出口采样仍可用），完整版待 1B 网络层收口。

## 6. 剩余任务（精确清单，按建议顺序）

1. **阶段二前端（小）**：`public/js/screens/room.js` 增量加「招募」按钮（冷却禁用 + tooltip），`public/i18n/*` 补 6 条招募词条，跑 `node tools/i18n.mjs check --all --strict`。完成后阶段二收尾。
2. **阶段一·A 尾活**：`public/js/ui/assetCache.js` 面板接入大厅/房间入口；对局期暂停批量任务（1.6）。
3. **阶段一·B 剩余（若恢复）**：
   - 网络层：`server/net.js` 补 `emergencySockets` WeakSet、完整 `setEmergency`（恢复顺延 `disconnectedAt` + 广播）、`congestion()` 真聚合、`onHello` 冻结期拒新身份、`sweep` 豁免冻结成员、`sendRaw` 超限仅终止非紧急 socket、`heartbeat` 紧急豁免；`lobby.handleMessage` 消息级门控 + `welcomeInfo.emergency`。
   - match 小修：`protocol.js` 补 `b.yield`；`setupVote.js`/`clientCombat.js` 的 `now()`→`gameNow()`；`pause.js` 顺延 `stage.turnDeadline`。
   - 结构决策：是否恢复并行分组选秀 / 多波 Unite 跳票（见 §4.2）。
4. **阶段三**：断线接管投票（`aiTakeover`/`takeover` 接线）、局内/等待聊天（`matchChat` 接线）、大厅发现前端与容量回退。
5. **阶段四**：皮肤选择 UI；紧凑线路（wire `S2C` 目录与 `V1_JSON_FALLBACK` 对齐、0.4.1 二十人房/五波 Unite 字段、`assetCache` 扩展位、内容寻址 Brotli/gzip）。
6. **阶段五**：账号末尾（记住密码 localStorage、登录/注册、令牌与会话转移、皮肤云端同步及不同步边界）。
7. **阶段六（收尾硬门槛）**：`npm run build-data` 重生成；`npm run golden`（有移动则 `golden:update` 逐场景说明）；`npm run ci` 全绿；恢复 `test/` 与 `ci-shards.json`。

## 7. 快速上手（下一次）

- 先读：`.codeartsdoer/specs/v041_restore_remain/{spec,design,tasks}.md`、本文件。
- 复现当前状态：`git status --short`（应为上述 15 文件改动 + `.security/`）。
- 冒烟启动：`node .codeartsdoer/specs/v041_restore_remain/_ref/smoke.mjs`（端口 0，打印 healthz 与素材端点状态）。
- 关键回归命令：
  - `node --test test/admin.test.js test/admin-accounts.test.js test/admin-announcements.test.js test/admin-operators.test.js`
  - `node --test test/onebot.test.js`
  - `node --test test/asset-cache-shared.test.js test/asset-cache-catalog.test.js test/bandwidth-emergency.test.js`
  - `node --test test/match/emergency-freeze.test.js test/emergency-network.test.js`（1B，当前部分红）