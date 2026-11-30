// 生成改动覆盖包：把「已跟踪但被改」与「未跟踪新增」的文件按仓库相对路径铺到一个暂存目录，
// 附 MANIFEST.txt / APPLY.txt，交给 PowerShell Compress-Archive 压成 zip。
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'F:/Github Files/Stronghold-Protocol';
const STAGE = path.join(ROOT, '.workbuddy/tmp/overlay-stage');
const OUT_DIR = path.join(ROOT, 'dist');

// 不属于「程序改动」的东西：用户上传的临时图、工程内部数据、暂存目录自身
const SKIP = [/^uploads\//, /^\.workbuddy\//, /^dist\//, /^node_modules\//];
const DEV_ONLY = [/^test\//, /^CODE_REVIEW\.md$/, /^UI_REWRITE_PROGRESS\.md$/];

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });

// 基线取「上游最后一次合并」，与索引/提交状态无关：这样先暂存或先提交都不会让清单变空
const BASE = 'origin/capacity-0.4.1';
const statusRows = git('diff', '--name-status', BASE).split('\n').filter(Boolean);
const modified = [];
const removed = [];
for (const row of statusRows) {
  const cells = row.split('\t');
  const rel = cells[cells.length - 1];
  if (cells[0].startsWith('D')) removed.push(rel);
  else modified.push(rel);
}
const untracked = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
if (removed.length) console.log('注意：基线之后被删除的文件不进包：' + removed.join(', '));
const addedSet = new Set(git('diff', '--name-only', '--diff-filter=A', BASE).split('\n').filter(Boolean));

const files = [...new Set([...modified, ...untracked])]
  .filter((f) => !SKIP.some((re) => re.test(f)))
  .sort();

fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(STAGE, { recursive: true });

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const rows = [];
let total = 0;
for (const rel of files) {
  const src = path.join(ROOT, rel);
  const dst = path.join(STAGE, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  const size = fs.statSync(src).size;
  total += size;
  rows.push({ rel, size, digest: sha(src), kind: addedSet.has(rel) || untracked.includes(rel) ? 'A' : 'M' });
}

const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const head = git('log', '-1', '--format=%h %ad', '--date=iso').trim();
const today = new Date().toISOString().slice(0, 10);

const pad = (n) => String(n).padStart(8, ' ');
const manifest = [
  `# Stronghold-Protocol 改动覆盖包 · v${version}`,
  `# 生成时间 ${new Date().toISOString()}   基线提交 ${head}`,
  `# 共 ${rows.length} 个文件（改 ${rows.filter((r) => r.kind === 'M').length} / 新增 ${rows.filter((r) => r.kind === 'A').length}）`,
  `# 格式：<状态> <字节> <sha256>  <相对路径>`,
  '',
  ...rows.map((r) => `${r.kind} ${pad(r.size)} ${r.digest}  ${r.rel}`),
  '',
].join('\n');
fs.writeFileSync(path.join(STAGE, 'MANIFEST.txt'), manifest);

const dev = rows.filter((r) => DEV_ONLY.some((re) => re.test(r.rel)));
const apply = `Stronghold-Protocol 改动覆盖包 v${version}
生成于 ${today}，基线提交 ${head}

## 安装

把这个 zip 解压到现有游戏目录的上一层（解压后会落进 Stronghold-Protocol/），覆盖同名文件即可。
目录结构就是仓库里的相对路径，不需要再找位置。

覆盖前请先关掉正在运行的服务端。

## 这个包里有什么

- ${rows.filter((r) => r.kind === 'M').length} 个被修改的文件、${rows.filter((r) => r.kind === 'A').length} 个新增文件，合计 ${(total / 1024 / 1024).toFixed(2)} MB
- MANIFEST.txt 记了每个文件的字节数与 sha256，可用来核对解压结果

## 玩家安装目录可以跳过的部分

这些都是开发用的，部署给玩家时不用覆盖：
${dev.map((r) => `  - ${r.rel}`).join('\n') || '  （无）'}

## 本版包含的功能改动

1. 全站 UI 重皮（34 个样式表 + 3 个前端模块）：罗德岛战术机能风，尺寸/选择器/断点全部保持原样。
2. 怪物阵营（入侵模式）接线补完，按 weishu-invasion 参考实现修掉 5 处：
   - 回合成长曲线改为读 data/invasion/round-scaling.json（原来恒为空，怪物不随回合变强）
   - 怪物羁绊数值表改为读 data/invasion/monster-bond-effects.json（原来 baseCount/spawnInterval/special 全空）
   - 出怪间隔恢复为 0.25（原来硬编码 1.5）
   - 干员侧红门坐标恢复为 [12,10] / [9,10]（原来是 [0,7] / [5,7]）
   - 敌人 key 推导恢复 \`chess_mon_*\` / \`_b\` 变体规则（原来直接回退到卡 id）
   - 棋子出战属性改用预览战斗的未取整实战值（含星级与备战加成），取不到时退回棋种基础属性

## 回滚

覆盖前把这些文件备份，或直接重新解压上一版发布包覆盖同一批路径。
MANIFEST.txt 里的 sha256 就是「覆盖后应该是什么」，用来判断哪些文件被动过。
`;
fs.writeFileSync(path.join(STAGE, 'APPLY.txt'), apply);

fs.mkdirSync(OUT_DIR, { recursive: true });
const zipPath = path.join(OUT_DIR, `Stronghold-Protocol-overlay-v${version}-${today}.zip`);
console.log(JSON.stringify({ zipPath, stage: STAGE, files: rows.length, modified: rows.filter((r) => r.kind === 'M').length, added: rows.filter((r) => r.kind === 'A').length, bytes: total, devOnly: dev.length }));
