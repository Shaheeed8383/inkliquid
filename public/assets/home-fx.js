// Home page effects: the living mask, live market streams and the step into the terminal.
// Decoration only. The page works without this file, and nothing here is invented data:
// if live prices cannot load, the streams stay hidden.
const $ = s => document.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || readFlag('sl_still');
const phone = matchMedia('(max-width: 620px)').matches;
// Phones and slower computers get fewer lines and a lower resolution.
const light = phone || navigator.connection?.saveData || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
const FIG = { w: 1536, h: 1024, cx: 773, cy: 470 };
const EYES = [
  [[604, 352], [612, 392], [652, 424], [690, 447], [734, 474], [746, 530], [751, 632]],
  [[931, 352], [923, 392], [888, 424], [850, 447], [812, 474], [803, 530], [800, 632]]
];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function readFlag(k) { try { return localStorage.getItem(k) === '1' } catch { return false } }

/* ---------- live market data ---------- */
const COINS = phone ? ['BTC', 'ETH', 'SOL', 'HYPE'] : ['BTC', 'ETH', 'SOL', 'HYPE', 'XRP', 'DOGE'];
const market = { rows: [], energy: 0, mids: [], dread: 0, flash: 0 };
addEventListener('sl-flash', () => { market.flash = 1 });
document.addEventListener('pointerdown', e => { if (e.target.closest('.button,.login,.demoGo button,.demoClose')) market.flash = 1 }, { passive: true });
async function candles(coin) {
  const end = Date.now();
  const r = await fetch('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'candleSnapshot', req: { coin, interval: '15m', startTime: end - 864e5, endTime: end } })
  });
  if (!r.ok) throw Error('Prices unavailable');
  const px = (await r.json()).map(c => +c.c).filter(v => v > 0);
  if (px.length < 24) throw Error('Not enough prices');
  return px;
}
async function loadMarkets() {
  const got = await Promise.allSettled(COINS.map(candles));
  const rows = got.flatMap((r, i) => {
    if (r.status !== 'fulfilled') return [];
    const px = r.value, lo = Math.min(...px), hi = Math.max(...px), span = hi - lo || 1;
    return [{ coin: COINS[i], chg: (px.at(-1) / px[0] - 1) * 100, shape: px.map(v => (v - lo) / span * 2 - 1) }];
  });
  if (!rows.length) return;
  market.rows = rows;
  paintStrip();
  paintMood();
}
// The page takes on the colour of BTC's day. Quiet days stay violet.
function paintMood() {
  const btc = market.rows.find(r => r.coin === 'BTC'); if (!btc) return;
  let m = $('.mood'); if (!m) { m = document.createElement('div'); m.className = 'mood'; m.setAttribute('aria-hidden', 'true'); document.body.prepend(m) }
  const size = Math.abs(btc.chg);
  m.dataset.day = size < .1 ? 'flat' : btc.chg > 0 ? 'up' : 'down';
  m.style.opacity = clamp(.34 + size * .16, .34, 1).toFixed(2);
}
function paintStrip() {
  let strip = $('.liveStrip');
  if (!strip) return;
  strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Live 24 hour price change'); strip.classList.add('on');
  strip.replaceChildren(...market.rows.slice(0, 4).map(r => {
    const s = document.createElement('span'), b = document.createElement('b');
    s.textContent = r.coin + ' ';
    b.className = r.chg >= 0 ? 'up' : 'down';
    b.textContent = (r.chg >= 0 ? '+' : '−') + Math.abs(r.chg).toFixed(2) + '%';
    s.append(b);
    return s;
  }));
}
// The eyes react to how far BTC moved over the last ten seconds.
let socket, socketRetry = 0;
function watchBtc() {
  if (document.hidden || (socket && socket.readyState < 2)) return;
  socket = new WebSocket('wss://api.hyperliquid.xyz/ws');
  socket.onopen = () => { socketRetry = 0; socket.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'bbo', coin: 'BTC' } })) };
  socket.onmessage = e => {
    let d; try { d = JSON.parse(e.data) } catch { return }
    const b = d.channel === 'bbo' && d.data?.bbo;
    if (!b?.[0] || !b?.[1]) return;
    const mid = (+b[0].px + +b[1].px) / 2, now = performance.now();
    if (!(mid > 0)) return;
    market.mids.push([now, mid]);
    while (market.mids.length > 1 && now - market.mids[0][0] > 10000) market.mids.shift();
    const signed = (mid / market.mids[0][1] - 1) * 1e4, bps = Math.abs(signed);
    // A falling price narrows the eyes.
    market.dread = clamp((-signed - .5) / 5, 0, 1);
    market.energy = Math.max(market.energy, clamp((bps - .6) / 6, 0, 1));
  };
  socket.onclose = () => { if (!document.hidden && socketRetry < 4) setTimeout(watchBtc, 2000 * 2 ** socketRetry++) };
}

/* ---------- the living mask ---------- */
const VERT = `#version 300 es
in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v;out vec4 o;
uniform sampler2D fig,aux;uniform vec2 box,tilt;uniform float energy,time,dread,flash,blink;uniform vec2 look;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 // Same framing as object-fit: cover, slightly larger so a turn never shows an edge.
 float a=box.x/box.y,ia=1.5;vec2 uv=v-.5;
 if(a<ia)uv.x*=a/ia;else uv.y*=ia/a;
 uv=uv*.97+vec2(.5,.495);
 vec2 amp=vec2(.042,.03),q=uv;
 for(int i=0;i<4;i++)q=uv-tilt*amp*(texture(aux,q).r-.42);
 vec4 c=texture(fig,q);vec3 m=texture(aux,q).rgb;
 float eye=clamp(min(c.r,c.b)-c.g,0.,1.)*m.g;
 // Lids close from both ends of each eye; what is left burns hotter.
 float open=smoothstep(0.,.045,(.5-abs((q.y-.342)/.30-.5))-(dread*.17+blink*.52));
 c.rgb*=mix(1.,open,clamp(eye*3.,0.,1.)*max(step(.01,dread),step(.01,blink)));eye*=mix(1.,open,max(step(.01,dread),step(.01,blink)));
 // The brightest point slides along the eyes toward the pointer.
 float gaze=exp(-dot((q-look)*vec2(5.2,6.4),(q-look)*vec2(5.2,6.4)));
 // Rim light follows the pointer.
 float violet=clamp(min(c.r,c.b)-c.g,0.,1.)*(1.-m.g);
 c.rgb*=.88;c.rgb+=violet*vec3(.62,.42,.95)*clamp(.25+tilt.x*(q.x-.5)*7.-tilt.y*(q.y-.5)*2.,0.,1.4)*c.a;
 // A pulse of light runs down the eyes when the market moves.
 float run=exp(-pow((q.y-(.32+fract(time*.55)*.38))*11.,2.));
 float glow=.32+.09*sin(time*1.25)+energy*(1.1+1.3*run);
 vec3 light=mix(vec3(.74,.52,1.),vec3(1.,.36,.46),dread*.85);
 // Narrowed: only the bright core of each eye stays lit.
 float slit=smoothstep(.30,.72,eye);c.rgb=mix(c.rgb,mix(c.rgb*(1.-clamp(eye*2.2,0.,.8)),vec3(1.,.42,.5)*slit,slit),dread);eye=mix(eye,slit*(.55+flash*1.6),dread);
 glow=min(glow,mix(3.,.75,dread))+flash*.9+gaze*mix(.95,.4,dread);
 c.rgb+=eye*mix(light,vec3(1.),.45)*glow*1.5*c.a;
 vec3 halo=m.b*light*glow*(.55+energy*.55)*(1.-dread*.72);
 // Slow smoke behind the figure.
 vec2 s=uv*vec2(3.2,2.4);float smoke=noise(s+vec2(time*.05,-time*.09))*.6+noise(s*2.3-vec2(time*.07,time*.05))*.4;
 float back=exp(-dot((uv-vec2(.5+tilt.x*.03,.4))*vec2(2.3,1.9),(uv-vec2(.5+tilt.x*.03,.4))*vec2(2.3,1.9))*2.2);
 vec3 behind=vec3(.30,.20,.52)*back*(.28+.55*smoke)*(.8+energy*.7);
 float ba=clamp(back*.55*smoke,0.,.5);
 vec3 rgb=c.rgb+halo*c.a+behind*(1.-c.a);
 o=vec4(rgb,clamp(c.a+ba*(1.-c.a),0.,1.));
}`;
function loadImage(src) { const i = new Image(); i.src = src; return i.decode().then(() => i) }
// Pictures are decoded away from the page's own work, so nothing else stutters while the mask loads.
async function texture(src, pre) {
  try { const r = await fetch(src, { cache: 'force-cache' }); if (r.ok) return [await createImageBitmap(await r.blob(), { premultiplyAlpha: pre ? 'premultiply' : 'none' }), true] } catch { }
  return [await loadImage(src), false];
}
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
async function livingMask() {
  const frame = $('.archFrame'), img = frame?.querySelector('img');
  if (!img) return;
  const cv = document.createElement('canvas');
  cv.className = 'maskLive'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const [fig, aux] = await Promise.all([texture(img.currentSrc || img.src, true), texture('/assets/shadow-depth.webp', false)]);
  const prog = gl.createProgram(), parallel = gl.getExtension('KHR_parallel_shader_compile');
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  // Asking too early would freeze the page until the graphics driver is done.
  if (parallel) for (let i = 0; i < 240 && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR); i++) await nextFrame();
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(prog, n);
  for (const [i, [[image, ready], name, pre]] of [[fig, 'fig', true], [aux, 'aux', false]].entries()) {
    await nextFrame();
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pre && !ready);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u(name), i); image.close?.();
  }
  const U = { box: u('box'), tilt: u('tilt'), energy: u('energy'), time: u('time'), dread: u('dread'), flash: u('flash'), blink: u('blink'), look: u('look') };
  let sharp = light ? 1.5 : 2, resized = true;
  new ResizeObserver(() => { resized = true }).observe(frame);
  const fit = () => {
    if (!resized) return; resized = false;
    const r = Math.min(devicePixelRatio || 1, sharp), w = Math.round(frame.clientWidth * r), h = Math.round(frame.clientHeight * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h) }
    gl.uniform2f(U.box, w, h);
  };
  const aim = { x: 0, y: 0, on: false }, now = { x: 0, y: 0 };
  let glow = 0, dread = 0, nextBlink = 0, born = 0, frames = 0, spent = 0;
  addEventListener('pointermove', e => {
    const b = frame.getBoundingClientRect();
    aim.x = clamp((e.clientX - b.left - b.width / 2) / (innerWidth * .5), -1, 1);
    aim.y = clamp((e.clientY - b.top - b.height * .42) / (innerHeight * .6), -1, 1);
    aim.on = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { aim.on = false });
  // On phones it looks where you touched, then drifts back.
  let rest = 0; addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const b = frame.getBoundingClientRect(); aim.x = clamp((e.clientX - b.left - b.width / 2) / (innerWidth * .5), -1, 1); aim.y = clamp((e.clientY - b.top - b.height * .42) / (innerHeight * .6), -1, 1); aim.on = true; clearTimeout(rest); rest = setTimeout(() => { aim.on = false }, 2600) }, { passive: true });
  cv.addEventListener('webglcontextlost', () => { frame.classList.remove('isLive', 'isWaking', 'isAwake'); cv.remove() });
  loops.push({
    el: frame, draw(t, dt) {
      if (frame.classList.contains('isMine') && cv.isConnected) return;
      fit();
      // It starts exactly where the still picture is, then eases into moving over two seconds.
      if (!born) { born = t; nextBlink = t + 4.5 }
      const age = t - born, wake = smooth(clamp(age / 2, 0, 1)), dawn = Math.sin(clamp((age - .35) / 1.7, 0, 1) * Math.PI) ** 2;
      // If this device can't keep up, draw fewer pixels rather than fewer frames.
      if (age > 1 && frames < 45 && dt < .09) { spent += dt; if (++frames === 45 && spent / 45 > .021 && sharp > 1) { sharp = sharp > 1.5 ? 1.25 : 1; resized = true; frames = 0; spent = 0; streamsSlow = true } }
      // With no pointer, as on phones, the figure drifts slowly by itself.
      const tx = aim.on ? aim.x : Math.sin(t * .42) * .62, ty = aim.on ? aim.y : Math.sin(t * .31 + 1) * .35, k = 1 - Math.exp(-dt * 3.2);
      now.x += (tx - now.x) * k; now.y += (ty - now.y) * k;
      glow += (market.energy - glow) * (1 - Math.exp(-dt * (market.energy > glow ? 9 : 1.1)));
      market.energy *= Math.exp(-dt * .7);
      gl.uniform2f(U.tilt, now.x * wake, now.y * wake); gl.uniform1f(U.energy, glow + dawn * .3); gl.uniform1f(U.time, t);
      dread += (market.dread - dread) * (1 - Math.exp(-dt * 2.6)); market.flash *= Math.exp(-dt * 3.4); if (market.flash < .004) market.flash = 0;
      if (t > nextBlink + .38) nextBlink = t + 4 + Math.random() * 5;
      const lid = t > nextBlink ? Math.sin(clamp((t - nextBlink) / .38, 0, 1) * Math.PI) ** 2 : 0;
      gl.uniform1f(U.dread, dread < .02 ? 0 : dread); gl.uniform1f(U.flash, market.flash); gl.uniform1f(U.blink, lid); gl.uniform2f(U.look, .503 + now.x * .13, .47 + now.y * .13);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!cv.isConnected) {
        frame.append(cv); frame.classList.add('isWaking');
        // Two frames are already drawn before the fade begins; the still picture leaves once it is covered.
        requestAnimationFrame(() => requestAnimationFrame(() => { frame.classList.add('isLive'); setTimeout(() => frame.classList.add('isAwake'), 1250) }));
      }
    }
  });
}

/* ---------- market streams ---------- */
function streams() {
  const cv = document.createElement('canvas');
  cv.className = 'streams'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const g = cv.getContext('2d'), N = 90, STRANDS = light ? 3 : 5;
  let W = 0, H = 0, shown = 0;
  const fit = () => {
    const r = Math.min(devicePixelRatio || 1, 1.5), w = cv.clientWidth, h = cv.clientHeight;
    if (w === W && h === H) return;
    W = w; H = h; cv.width = Math.round(w * r); cv.height = Math.round(h * r); g.setTransform(r, 0, 0, r, 0, 0);
  };
  const at = (row, k) => { const f = clamp(k, 0, 1) * (row.shape.length - 1), i = Math.floor(f); return row.shape[i] + ((row.shape[i + 1] ?? row.shape[i]) - row.shape[i]) * (f - i) };
  loops.push({
    el: cv, slow: light, draw(t, dt) {
      if (!market.rows.length) return;
      fit(); shown = Math.min(1, shown + dt * .6);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt';
      const rows = market.rows, amp = phone ? 34 : 56;
      rows.forEach((row, i) => {
        const rgb = row.chg >= 0 ? '112,226,178' : '244,122,132', mid = H * (.17 + .68 * (i + .5) / rows.length);
        const y = (k, s) => mid - at(row, k) * amp + Math.sin(k * 7 + t * .35 + i * 1.7 + s * .5) * (3 + s * 3.4);
        for (let s = 0; s < STRANDS; s++) {
          g.beginPath();
          for (let n = 0; n <= N; n++) { const k = n / N, X = k * (W + 60) - 30; n ? g.lineTo(X, y(k, s)) : g.moveTo(X, y(k, s)) }
          g.strokeStyle = `rgba(${rgb},${(.17 - s * .024) * shown})`; g.lineWidth = s ? .7 : 1.1; g.stroke();
        }
        // Light running along the real price path.
        for (let p = 0; p < 2; p++) {
          const head = (t * (.045 + i * .006) + p * .5 + i * .23) % 1.25, tail = .15;
          let px = null, py = 0;
          for (let n = 0; n <= 16; n++) {
            const k = head - tail + tail * n / 16;
            if (k < 0 || k > 1) { px = null; continue }
            const X = k * (W + 60) - 30, Y = y(k, 0);
            if (px !== null) { g.strokeStyle = `rgba(${rgb},${.75 * (n / 16) ** 2 * shown})`; g.lineWidth = 1.8; g.beginPath(); g.moveTo(px, py); g.lineTo(X, Y); g.stroke() }
            px = X; py = Y;
          }
          if (px !== null) {
            const r = g.createRadialGradient(px, py, 0, px, py, 11);
            r.addColorStop(0, `rgba(255,255,255,${.8 * shown})`); r.addColorStop(.22, `rgba(${rgb},${.5 * shown})`); r.addColorStop(1, `rgba(${rgb},0)`);
            g.fillStyle = r; g.fillRect(px - 11, py - 11, 22, 22);
          }
        }
      });
    }
  });
}

/* ---------- one shared loop; it stops when the hero is off screen or the tab is hidden ---------- */
const loops = [];
let streamsSlow = false;
let last = 0, running = false;
function step(ms) {
  if (document.hidden || entering) { running = false; return }
  const dt = Math.min(.1, (ms - last) / 1000 || .016); last = ms;
  let any = false;
  for (const l of loops) {
    if (!l.seen) continue;
    any = true; l.wait = (l.wait || 0) + dt;
    if ((l.slow || (streamsSlow && l.el.className === 'streams')) && l.wait < .03) continue;
    l.draw(ms / 1000, l.wait); l.wait = 0;
  }
  running = any;
  if (any) requestAnimationFrame(step);
}
function start() {
  const wake = () => { if (!running && !document.hidden && !entering) { running = true; last = performance.now(); requestAnimationFrame(step) } };
  resume = wake;
  const io = new IntersectionObserver(es => { for (const e of es) { const l = loops.find(x => x.el === e.target); if (l) l.seen = e.isIntersecting } wake() });
  for (const l of loops) io.observe(l.el);
  document.addEventListener('visibilitychange', () => { if (document.hidden) socket?.close(); else { market.mids = []; socketRetry = 0; watchBtc(); wake() } });
}

/* ---------- enter the shadow ----------
   Every layer is drawn once, then only moved, scaled and faded. The graphics chip does that by
   itself, so the zoom stays smooth even while the page is busy. The next page is fetched during
   the zoom and opened when it ends, so it can never cut in halfway. */
let entering = null, resume = () => { };
const DUR = 1150;
function leave() { entering?.remove(); entering = null; const h = $('.heroArt'); h.getAnimations?.().forEach(x => x.cancel()); resume() }
const fetched = new Set();
function warm(href) {
  if (fetched.has(href)) return; fetched.add(href);
  const l = document.createElement('link'); l.rel = 'prefetch'; l.href = href;
  l.onload = async () => {
    try {
      const page = await (await fetch(href, { cache: 'force-cache' })).text();
      for (const [src] of page.matchAll(/\/assets\/(?:terminal-[a-f0-9]+\.js|pro-desk\.css\?v=[a-f0-9]+)/g)) { if (fetched.has(src)) continue; fetched.add(src); const x = document.createElement('link'); x.rel = 'prefetch'; x.href = src; document.head.append(x) }
    } catch { }
  };
  document.head.append(l);
}
function layer(w, h, r, draw) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r)); const g = c.getContext('2d'); g.scale(r, r); draw(g); return c }
function enter(href) {
  warm(href);
  const W = innerWidth, H = innerHeight, box = document.createElement('div'), img = $('.archFrame img'), frame = $('.archFrame');
  box.className = 'enterShadow'; box.setAttribute('aria-hidden', 'true'); entering = box;
  // Start from the figure exactly where it stands, or from the centre when it is scrolled away.
  const b = frame.getBoundingClientRect(), seen = b.bottom > H * .2 && b.top < H * .8;
  // A visitor's own mask is what they zoom into, once they have one.
  const own = seen && frame.mine && frame.querySelector('.myMask svg')?.getBoundingClientRect();
  const s0 = seen ? b.height / .97 / FIG.h : H * .55 / FIG.h, x0 = own ? own.left + own.width / 2 : seen ? b.left + b.width / 2 + (FIG.cx - 768) * s0 : W / 2, y0 = own ? own.top + own.height * .5 : seen ? b.top + b.height / 2 + (FIG.cy - 506.9) * s0 : H / 2;
  const dark = document.createElement('i'); dark.className = 'enterDark';
  const move = document.createElement('div'); move.className = 'enterMove'; move.style.cssText = `left:${x0}px;top:${y0}px`;
  const pic = new Image(); pic.src = img.currentSrc || img.src; pic.style.cssText = `left:${-FIG.cx * s0}px;top:${-FIG.cy * s0}px;width:${FIG.w * s0}px;height:${FIG.h * s0}px`;
  if (own) { pic.src = frame.mine; pic.style.cssText = `left:${-own.width / 2}px;top:${-own.height / 2}px;width:${own.width}px;height:${own.height}px` }
  // The eyes are drawn several times larger than they first appear, so they stay sharp as they grow.
  const ew = 520 * s0, eh = 460 * s0, eyes = layer(ew, eh, Math.min(light ? 3 : 4.5, 1700 / ew), g => {
    g.translate(ew / 2, eh / 2 - 20 * s0); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [w, a, c] of [[34, .035, '140,84,255'], [26, .045, '146,92,255'], [19, .06, '154,102,255'], [13, .085, '164,114,255'], [8, .13, '180,134,255'], [4.6, .24, '208,176,255'], [2, .95, '246,238,255']]) {
      g.globalAlpha = a; g.strokeStyle = `rgb(${c})`; g.lineWidth = w * s0 * 1.15;
      for (const e of EYES) { const p = e.map(([x, y]) => [(x - FIG.cx) * s0, (y - FIG.cy) * s0]); g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.bezierCurveTo(...p[4], ...p[5], ...p[6]); g.stroke() }
    }
  });
  eyes.style.cssText = `left:${-ew / 2}px;top:${-eh / 2 + 20 * s0}px;width:${ew}px;height:${eh}px`;
  move.append(pic); if (!own) move.append(eyes); box.append(dark, move);
  const R = Math.hypot(W, H) / 2, rays = [0, 1].map(k => {
    const c = layer(R * 2, R * 2, Math.min(1, 1100 / R / 2), g => {
      g.translate(R, R); g.lineCap = 'round'; const n = light ? 26 : 44;
      for (let i = 0; i < n; i++) {
        const a = (i + k * .5) * 2.399963, d = R * (.1 + .85 * ((i * .618 + k * .3) % 1)), len = 14 + d * .3, ca = Math.cos(a), sa = Math.sin(a), l = g.createLinearGradient(ca * d, sa * d, ca * (d + len), sa * (d + len)), rgb = i % 4 ? '205,189,242' : '159,232,255';
        l.addColorStop(0, `rgba(${rgb},0)`); l.addColorStop(1, `rgba(${rgb},.85)`); g.strokeStyle = l; g.lineWidth = 1.2 + (i * .37 % 1); g.beginPath(); g.moveTo(ca * d, sa * d); g.lineTo(ca * (d + len), sa * (d + len)); g.stroke();
      }
    });
    c.className = 'enterRays'; c.style.cssText = `width:${R * 2}px;height:${R * 2}px;margin:${-R}px`; box.append(c); return c;
  });
  const night = document.createElement('i'); night.className = 'enterNight'; box.append(night);
  document.body.append(box);
  try { sessionStorage.setItem('sl_enter', String(Date.now())) } catch { }
  const time = { duration: DUR, fill: 'both' }, steps = 48;
  // Equal steps in size feel uneven; equal ratios feel like one steady push forward.
  const path = Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps, z = t ** 2.1 * 3.5, m = smooth(Math.min(1, t * 1.25)); return { transform: `translate3d(${((W / 2 - x0) * m).toFixed(2)}px,${((H / 2 - y0) * m).toFixed(2)}px,0) scale(${Math.exp(z).toFixed(4)})` } });
  const go = pic.decode().catch(() => { }).then(() => {
    if (entering !== box) return;
    if (seen) $('.heroArt').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 60, fill: 'both' });
    dark.animate([{ opacity: 0 }, { opacity: 1, offset: .4 }, { opacity: 1 }], time);
    move.animate(path, time);
    pic.animate([{ opacity: 0 }, { opacity: 1, offset: .13 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .92 }, { opacity: 0 }], time);
    eyes.animate([{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 1, offset: .74 }, { opacity: 0, offset: .97 }, { opacity: 0 }], time);
    rays.forEach((c, k) => c.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(.42)', opacity: 0, offset: .22 + k * .1 }, { transform: `scale(${1.1 - k * .2})`, opacity: .8, offset: .7 + k * .05 }, { transform: 'scale(2.6)', opacity: 0 }], { ...time, easing: 'ease-in' }));
    return night.animate([{ opacity: 0 }, { opacity: 0, offset: .66 }, { opacity: 1, offset: .97 }, { opacity: 1 }], time).finished;
  }).then(() => { if (entering === box) location.assign(href) }).catch(() => { });
  setTimeout(() => { if (entering === box) leave() }, 9000);
  return go;
}
function enterLinks() {
  document.addEventListener('click', e => {
    const a = e.target.closest('.heroActions a,.closing a,.demoOrder a');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!entering) enter(a.href);
  });
  // Start fetching as soon as someone reaches for the button.
  for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, e => { const a = e.target.closest?.('.heroActions a,.closing a,.demoOrder a'); if (a) warm(a.href) }, { passive: true });
  addEventListener('pageshow', e => { if (e.persisted) leave() });
}

let sfx = null;
import('/assets/home-shadow.js?v=18e410ba88').then(m => m.mountShadow({ still, light, sound: () => sfx })).catch(() => { $('.who')?.remove() });
import('/assets/sound.js?v=4d149e6249').then(m => { sfx = m; m.button($('#soundBtn')) }).catch(() => { });
import('/assets/home-break.js?v=2bfb713604').then(m => m.mountBreak($('#glass'), market, still)).catch(() => { });
import('/assets/home-demo.js?v=9246ed962f').then(m => m.mountDemo($('#demo'), market, still)).catch(() => { });
loadMarkets().catch(() => { });
setInterval(() => { if (!document.hidden) loadMarkets().catch(() => { }) }, 60000);
if (!still) {
  streams();
  enterLinks();
  livingMask().catch(() => { }).finally(start);
  watchBtc();
}
