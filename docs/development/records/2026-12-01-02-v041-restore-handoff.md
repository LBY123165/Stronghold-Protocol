# 交接记录 · 上游 v0.4.1 本地扩展重做收尾（2026-12-01）

> 承上：`docs/development/records/2026-12-01-01-v041-restore-handoff.md`。  
> 分支：`capacity-0.4.1`。当前已完成 **9 批提交**，整体进度约 **97%**。

## 1. 本轮已提交记录（9 批）

1. `b8c22ecb` — 恢复运维后台、OneBot群招募及房间前端接线
2. `98e2c348` — 恢复素材预缓存管理器及四入口准入接线
3. `b12e145b` — 接入断线接管、聊天、大厅发现前端并补齐i18n词条
4. `8176839a` — 接入带宽应急网络层与对局冻结基础机制
5. `17797821` — 在0.4.1基座重写分组并行BP与联防跳票投票
6. `0fe926d9` — 对齐wire-codec的C2S/S2C与v1扩展契约
7. `ef9c6550` — 在public/js/net.js接入紧凑线路wire协商
8. `b887107d` — 在server/net.js接入紧凑线路wire编码与hello协商
9. `59cf960a` — 补齐uniteSkipVoteView视图方法

## 2. 已全绿验证项

- `npm run golden`：roster 49 / bonds 46 / fields 22 / matches 21 / standins 10 / diy 143 **100% 通过**
- `node tools/i18n.mjs check --all --strict`：`en`/`ja`/`ko`/`zh-TW` 各 2703/2703（100%，0 missing，0 errors）
- `eslint --quiet .`：**0 errors**
- `test/docs-paths.test.js`：**8/8**
- `test/asset-cache-admission.test.js`：**12/12**
- `admin*`（32/32）、`onebot`（16/16）、`skins*`（34/34）、`accounts`（3/3）均全绿

## 3. 剩余待收口项（4 个文件共 8 个单项）

1. **`test/match/emergency-freeze.test.js`（8/11 通过，余 3 项）**
   - `disconnect cancels setup vote during freeze and restores exactly its saved INFO time`（`54000 !== 24000`，`setupVote.js` 恢复 `deadline` 需用冻结时钟）
   - `solo disconnect during protection clears solo pause without shortening the held authority deadline`（`'server' !== 'client'`）
   - `UNITE protection holds the running wave and defers majority changes from disconnected voters`（冻结期 `uniteSkipVoteView`/`voteUniteSkip` 需保留断线成员至恢复）

2. **`test/wire-codec.test.js`（11/14 通过，余 3 项）**
   - `all four current twenty-seat event families restore every parallel page and personal reward`（`1 !== 5`）
   - `current twenty-seat client reports and all five Unite rounds retain their complete JSON meaning`（`undefined !== 5`）
   - `current twenty-seat leader/hidden-core, departure, resync and result fixtures restore exactly`（`2700000 !== 2565000`）

3. **`test/emergency-network.test.js`（5/6 通过，余 1 项）**
   - `frozen match token remains usable beyond its reconnect window; roomless token does not`（第 118 行 `welcome.resumed` 为 `undefined`）

4. **`test/ai-takeover-version.test.js`（5/6 通过，余 1 项）**
   - `a phase change cancels the pending vote`（第 187 行 `g.test phase` 返回 `INTERNAL`）

## 4. 下一步建议

1. 依次修复上述 8 个单项。
2. 跑 `npm run ci` 与 `npm run golden` 确认全绿。
3. 清理未跟踪临时目录（`.codeartsdoer/specs/v041_restore_remain/_ref/` 勿提交）。
