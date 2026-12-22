import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Ink Liquid is its own project. Nothing here may name another chain or another site.
const words = ['star' + 'knet', 'star' + 'kware', 'voy' + 'ager.online', 'cai' + 'ro', 'star' + 'k liquid', 'star' + 'kliquid', 'star' + 'k_', 'token-st' + 'rk'];
test('No file, name or picture list mentions another project', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.ok(files.length > 300);
  for (const f of files) {
    let text = f + '\n'; try { text += readFileSync(f, 'latin1').replace(/base64,[A-Za-z0-9+/=]+/g, '').toLowerCase(); } catch { continue; } // deleted, not yet committed
    for (const w of words) assert.ok(!text.toLowerCase().includes(w), f + ' contains ' + w);
  }
});

test('No leftover merge marks in the published files',async()=>{
 const {readdirSync,readFileSync}=await import('node:fs');
 for(const f of readdirSync('public'))if(/\.(html|js|css|txt)$/.test(f))assert.doesNotMatch(readFileSync('public/'+f,'utf8'),/^(<{7}|>{7}) /m,f);
});
