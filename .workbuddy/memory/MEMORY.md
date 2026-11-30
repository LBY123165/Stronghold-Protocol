# Stronghold-Protocol 项目长期记忆

分支 `capacity-0.3.3`：20 人容量分支，已并入官方上游 v0.3.3（46cb66f9），长期维护在上游发布包之上。

## 合并上游的硬规则

1. **容量层以分支为准**。上游按四人局标定的参数（deflate 窗口、限流阈值、队列上限、帧大小上限、
   座位卡宽度 `--w` 的 `var(--n, 4)`）在 20 人局不再成立，必须逐条复核。见 [D033](docs/development/DECISIONS.md)。
2. **分支能力要逐项接回**，并区分「语义层 / 接线层 / 守卫 / 测试适配」四类。
3. **golden 是行为快照**：先验证实现正确，再重算快照。反过来会把 bug 固化进 golden。
4. **失败归属要同口径 + 逐条复跑**。批量失败更常见的解释是同一个环境因素在批量放大
   （删除保护的单轮预算、缺失的 Python 依赖、并发竞态），不要停在「这些用例属于某一类」。
5. **层叠上下文要查清再改**。上游把独占弹窗渲染在 `.screen`（z-index 1）内部，
   根层 `fixed; z-index: 75` 的分支层会浮在它之上仍可点——同一层里界面内的入口却被正确挡住，
   「行为不一致」才是缺陷所在。修法优先沿用上游自己的标记（`html.sp-modal-open`），不改上游文件。

## 测试跑法（本机 32 核）

- **跑分片回归必须限并发**：`node --test --test-concurrency=8 $(node tools/ci-shards.mjs --print <n> | tr '\n' ' ')`。
  不限并发会在第 787 个子测试后卡死（node 默认并发 = 核数，38 个测试文件各自起服务器互相挤占端口）。
  这是既有问题，不是改动引入的——遇卡死先在改动前的提交上复现一次再定性。
- **归因用串行口径**（`--test-concurrency=1`）排除并发伪失败。
- **Node 22.22 的两个坑**：`--test-isolation=none` 会报 `bad option`；`node --test test/ui/` 传目录会
  `MODULE_NOT_FOUND`。全量 UI 用 `node --test --test-concurrency=8 $(ls test/ui/*.test.js | tr '\n' ' ')`。
- 沙箱删除保护 `SAFE_DELETE_BULK_CONFIRM_REQUIRED` 的 `scope` 是 `turn`（单条命令内累计 50 次
  `fs.rmSync` 后触发），限并发后基本不出现。

## UI 改写 / 样式重构的硬规则

- 一批 UI 测试是**文本镜像**：`test/ui/{issue5-fold-camera,playtest5-ui,ui-leftovers-3533,ai-picks-last,
  match-topbar,round78-ui,sp-draft-look,...}` 直接正则匹配 CSS/JS 源码，连**声明顺序与换行**都断言。
  改写样式时，被断言的那条声明常常必须是规则里的最后一条，且 `{ position: …` 与结尾 `}` 要与原来同行。
  → 实战踩坑：`.shopbar-tab` 的 `box-shadow` 插到边框之后就失败；`.pcard.is-on` 多行化就失败。
- 改写前先 `grep -rn "<选择器>" test/`，确认哪些规则被当作契约；改完先跑这几个文件再跑全量。

## 本机环境

- `python3` 指向托管解释器（`~/.workbuddy/binaries/python/versions/3.13.12/`）。
  测试用 `spawnSync('python3', ...)` 调 Python，**依赖必须装进那个解释器**，不是 venv。
- Pillow 已在托管 `python3` 与隔离 venv 中装好（`tools/local-extract/requirements.txt` 声明的依赖）。
- `public/assets` 缺 19 个上游 0.3.3 新增干员的 Spine 模型（需本机客户端提取，`node tools/setup.mjs`）；
  `npm run assets` 能补回可下载的部分。这是上游同源缺陷，分支与上游表现一致。

## 调试手法

- **同口径对照**：给上游工作树做 `public/assets` 的 Junction 联接，上游跑**自己**的用例，
  即可证明缺陷归属。PowerShell 建：`New-Item -ItemType Junction`；
  拆：`[System.IO.Directory]::Delete($path, $false)`（`Remove-Item` 非交互模式会报错）。
  Git Bash 里 `cmd //c mklink` 参数解析会失败，别用。
- **逐帧类型统计**（帧数 / 解压后字节 / 线上字节 三项对照）：前两项一致、第三项暴涨，
  说明问题在编码或压缩环节，不在业务逻辑。这是定位「不改变内容、只改变大小」那类回归的关键手段。
- **浏览器探针要跟真实流程走**：上游「协议已失效」弹窗只在玩家被淘汰时出现，且只由
  「继续观战」/离开关闭——改 `alive` 回去不会让它消失。`downedArtReady()` 还要求游戏界面已挂载
  （`preloadDownedArt` 只在 `GameScreen` 里跑），探针不进 PREP 就永远测不到它。
- **别用 Python 文本模式改 CSS/JS**：Windows 上 `open(p,'w').write(s)` 会把 `\n` 悄悄写成 `\r\n`，
  而这套测试有大量 `@media (max-height: 430px) {\n` 这类**带换行的文本镜像**断言，一改就红，
  且 `git diff` 因为 autocrlf 看不出来。改完必须 `data.count(b'\r\n')==0`，或直接 `open(p,'wb')`。
