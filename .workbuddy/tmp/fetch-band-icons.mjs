import { readFileSync, existsSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/cn/assets/dyn/ui/autochess/%5Buc%5Dautochesscommon/arts/bandicon/';
const OUT = 'public/assets/band';
mkdirSync(OUT, { recursive: true });

// iconId for every band id, newest version data first
const map = new Map();
const versionDirs = readdirSync('data/versions').sort().reverse();
for (const v of versionDirs) {
  const p = join('data/versions', v, 'bands.json');
  if (!existsSync(p)) continue;
  for (const [id, b] of Object.entries(JSON.parse(readFileSync(p, 'utf8')))) {
    if (b?.iconId && !map.has(id)) map.set(id, b.iconId);
  }
}
for (const [id, b] of Object.entries(JSON.parse(readFileSync('data/bands.json', 'utf8')))) {
  if (b?.iconId && !map.has(id)) map.set(id, b.iconId);
}

const missing = [...map.keys()].filter((id) => !existsSync(join(OUT, `${id}.png`)));
console.log('missing', missing.length);

let ok = 0, fail = 0;
const queue = [...missing];
const worker = async () => {
  while (queue.length) {
    const id = queue.shift();
    const iconId = map.get(id);
    const names = [`${iconId}.png`, `${id}.png`];
    let done = false;
    for (const n of names) {
      try {
        const res = await fetch(BASE + n, { signal: AbortSignal.timeout(25000) });
        if (!res.ok) continue;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 200) continue;
        writeFileSync(join(OUT, `${id}.png`), buf);
        ok++; done = true; break;
      } catch { /* try next name */ }
    }
    if (!done) { fail++; console.log('FAIL', id, iconId); }
  }
};
await Promise.all(Array.from({ length: 6 }, worker));
console.log('downloaded', ok, 'failed', fail);
