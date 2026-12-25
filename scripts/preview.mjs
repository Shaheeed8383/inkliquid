// Local copy of the site with a temporary in-memory database. Nothing is sent to Ink.
import http from 'node:http';
import { registerHooks } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

for (const k of Object.keys(process.env)) if (/^(INK_|ADMIN_|SL_)/.test(k)) delete process.env[k];
registerHooks({ resolve(s, c, n) { return s.endsWith('cloudflare/store.mjs') ? { shortCircuit: true, url: new URL('./memory.mjs', import.meta.url).href } : n(s, c); } });
const { default: api } = await import('../server/api.mjs');
const port = 5311, origin = 'http://localhost:' + port, root = path.resolve('public');
const types = { '.glb': 'model/gltf-binary', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    if (url.pathname.startsWith('/api/')) {
      const r = await api(new Request(url, { method: req.method, headers: req.headers, body: req.method === 'POST' ? req : undefined, duplex: 'half' }));
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const receipt = url.pathname.match(/^\/receipt\/([a-f0-9]{12})$/i);
    let file = path.join(root, decodeURIComponent(receipt ? '/receipt.html' : url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.extname(file)) file = ['about', 'stats', 'feedback', 'graveyard', 'masks', 'story', 'own', 'weekly', 'docs'].includes(url.pathname.slice(1)) ? file + '.html' : path.join(root, 'terminal.html');
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    let body = await readFile(file); if (receipt) body = String(body).replaceAll('__RECEIPT_ID__', receipt[1]).replaceAll('__RECEIPT_URL__', origin + url.pathname);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(body);
  } catch (e) { res.writeHead(e.code === 'ENOENT' ? 404 : 500); res.end(); }
}).listen(port, '127.0.0.1', () => console.log('Ink Liquid is at ' + origin));
