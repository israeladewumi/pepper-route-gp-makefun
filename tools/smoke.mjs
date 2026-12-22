// Smoke check: title counts true of the code, selftest assertions,
// no network references, every module parses, screenshots in caps.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { runSelftest } from '../game/src/selftest.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fail = [];
const ok = (name, cond) => { console.log((cond ? 'ok   ' : 'FAIL ') + name); if (!cond) fail.push(name); };

const title = 'PEPPER ROUTE GP: drift the pepper line, tighter drift hotter boost, one peel ends it - 12 circuits, 8 racers, 12 items, 96 medals, 6 modes, 3 laps';
console.log('title chars', title.length, 'numbers', (title.match(/\d+/g) || []).length);
ok('title 100-160 chars', title.length >= 100 && title.length <= 160);
ok('title >=3 numbers', (title.match(/\d+/g) || []).length >= 3);

const report = runSelftest();
for (const r of report.results) if (!r.pass) console.log('FAIL selftest: ' + r.name);
console.log('selftest', report.passed + '/' + report.total);
ok('selftest all pass', report.ok);

const index = readFileSync(join(root, 'game/index.html'), 'utf8');
ok('index title matches entry title', index.includes('<title>' + title + '</title>'));

let gameBytes = 0;
let gameFiles = 0;
for (const dir of ['game', 'game/src']) {
  for (const f of readdirSync(join(root, dir))) {
    const p = join(root, dir, f);
    if (statSync(p).isFile()) {
      gameFiles++;
      gameBytes += statSync(p).size;
      const src = readFileSync(p, 'utf8');
      if (/https?:\/\//.test(src)) ok('no network ref in ' + f, false);
      if (f.endsWith('.js')) {
        try { execFileSync('node', ['--check', p]); } catch { ok('parses ' + f, false); }
      }
    }
  }
}
console.log('game files', gameFiles, 'bytes', gameBytes);
ok('game under caps', gameFiles < 993 && gameBytes < 48 * 1024 * 1024);

const shots = readdirSync(join(root, 'screenshots')).filter(f => f.endsWith('.jpg'));
ok('4 screenshots', shots.length === 4);
for (const s of shots) {
  const size = statSync(join(root, 'screenshots', s)).size;
  console.log(s, size, 'bytes');
  ok(s + ' under 262144', size <= 262144);
}
console.log(fail.length ? 'SMOKE FAIL: ' + fail.join('; ') : 'SMOKE OK');
process.exit(fail.length ? 1 : 0);
