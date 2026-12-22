// Ink in motion on the home page: the cloud behind the mask, the stamp, the buttons and the live block well.
// Everything stops when it is off screen, when the tab is hidden, and for people who ask for less motion.
const $ = s => document.querySelector(s);
const flag = k => { try { return localStorage.getItem(k) === '1' } catch { return false } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || flag('sl_still');
const phone = matchMedia('(max-width: 760px)').matches;
const light = phone || navigator.connection?.saveData || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;

/* ---------- shared loop ---------- */
const jobs = []; let running = false, last = 0, pace = 16;
function tick(ms) {
  if (document.hidden || $('.enterShadow')) { running = false; return }
  const dt = Math.min(.1, (ms - last) / 1000); last = ms; pace += (Math.min(90, dt * 1000) - pace) * .06; let any = false;
  for (const j of jobs) { if (!j.seen) continue; any = true; j.wait += dt; if (j.wait < j.gap) continue; j.draw(j.wait); j.wait = 0 }
  running = any; if (any) requestAnimationFrame(tick);
}
const wake = () => { if (!running && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(tick) } };
const eye = new IntersectionObserver(es => { for (const e of es) { const j = jobs.find(x => x.el === e.target); if (j) { j.seen = e.isIntersecting; j.see?.(j.seen) } } wake() });
const run = (el, gap, draw, see) => { const j = { el, gap, draw, see, wait: 0, seen: false }; jobs.push(j); eye.observe(el); return j };
document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake);

/* ---------- 1. ink cloud behind the mask ---------- */
const FRAG = `precision highp float;
uniform vec2 S;uniform float T,F,A;uniform vec4 P[6];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
// Two soft steps are enough for the parts that only bend the picture.
float s(vec2 p){return .62*n(p)+.32*n(mat2(1.6,1.2,-1.2,1.6)*p);}
void main(){
 vec2 u=gl_FragCoord.xy/S,p=(u-.5)*vec2(S.x/S.y,1.);
 for(int i=0;i<6;i++){vec2 d=p-P[i].xy;float g=exp(-dot(d,d)*26.);p-=P[i].zw*g;p+=vec2(-d.y,d.x)*g*length(P[i].zw)*2.6;}
 vec2 e=p/vec2(.40,.46);float d=length(e),reach=mix(.35,1.18,F);
 if(d>reach+.62){gl_FragColor=vec4(0.);return;}
 vec2 q=p*2.3+vec2(0.,T*.055);
 vec2 w=vec2(s(q+vec2(0.,T*.05)),s(q+vec2(5.2,1.3-T*.04)));
 vec2 r=vec2(b(q+3.2*w+vec2(1.7,9.2)),b(q+3.2*w+vec2(8.3,2.8)+T*.03));
 float f=b(q+2.7*r);
 // The cloud grows out from the mask when the page opens.
 float body=smoothstep(reach,reach*.42,d+(f-.5)*1.15);
 float curl=smoothstep(.30,.78,f)*.75+pow(clamp(r.x*1.25,0.,1.),4.)*.8;
 float edge=pow(1.-abs(2.*fract(f*3.2+r.y)-1.),5.)*.32;
 float k=body*(curl+edge)*A;
 k*=smoothstep(0.,.13,u.x)*smoothstep(1.,.87,u.x)*smoothstep(0.,.12,u.y)*smoothstep(1.,.88,u.y);
 vec3 c=mix(vec3(.16,.05,.44),vec3(.45,.21,.96),clamp(curl,0.,1.));c=mix(c,vec3(.80,.68,1.),clamp(edge*1.5+pow(r.x,6.)*2.,0.,.8));
 k=clamp(k,0.,.92);gl_FragColor=vec4(c*k,k);
}`;
function cloud() {
  const side = $('.heroSide'), art = $('.heroArt'), cv = document.createElement('canvas');
  cv.className = 'inkCloud'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['S', 'T', 'F', 'A', 'P'].map(k => [k, gl.getUniformLocation(pr, k)]));
  art.before(cv);
  let W = 0, H = 0, rate = light ? .28 : .38, level = 0, t = 40, grown = 0, settle = 0;
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight, a = Math.max(2, w * rate | 0), c = Math.max(2, h * rate | 0); W = w; H = h; if (cv.width === a && cv.height === c) return; cv.width = a; cv.height = c; gl.viewport(0, 0, a, c); if (grown === 1) level = Math.min(level, 1) };
  size(); new ResizeObserver(size).observe(cv);
  // Six recent strokes of the pointer push and curl the ink, then let go.
  const pts = new Float32Array(24); let at = 0, px = null, py = 0;
  const stir = e => {
    const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - .5) * r.width / r.height, y = .5 - (e.clientY - r.top) / r.height;
    if (px !== null && Math.abs(x) < 1.2 && Math.abs(y) < .7) { const dx = x - px, dy = y - py, l = Math.hypot(dx, dy); if (l < .035) return; const m = Math.min(.17, l * 1.4) / l; pts.set([x, y, dx * m, dy * m], at * 4); at = (at + 1) % 6 }
    px = x; py = y;
  };
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', stir, { passive: true });
  cv.addEventListener('webglcontextlost', () => cv.remove());
  const job = run(cv, light ? 1 / 26 : 1 / 32, dt => {
    if (!cv.isConnected || (level > 1 && grown === 1)) return;
    t += dt; grown = Math.min(1, grown + dt / 2.6); const ease = 1 - (1 - grown) ** 3;
    const keep = Math.exp(-dt * 1.15); for (let i = 0; i < 6; i++) { pts[i * 4 + 2] *= keep; pts[i * 4 + 3] *= keep }
    // When the page cannot keep up, the cloud gets softer and slower, then holds still, so scrolling stays smooth.
    if (!level && pace > 25 && t > 41.5) { level = 1; rate *= .62; job.gap = 1 / 18; size(); settle = t + 2 }
    else if (level === 1 && pace > 38 && t > settle) level = 2;
    gl.uniform2f(U.S, cv.width, cv.height); gl.uniform1f(U.T, t); gl.uniform1f(U.F, ease); gl.uniform1f(U.A, ease * (phone ? .8 : .95)); gl.uniform4fv(U.P, pts); gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}

/* ---------- 2. one drop for every real Ink block ---------- */
const RPC = 'https://rpc-gel-sepolia.inkonchain.com';
function well() {
  const box = $('.inkWell'); if (!box) return;
  const cv = box.querySelector('canvas'), out = box.querySelector('strong'), note = box.querySelector('small'), g = cv.getContext('2d'); if (!g) return;
  let W = 0, H = 0; const fit = () => { const r = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0) };
  fit(); new ResizeObserver(() => { fit(); if (still) paint(0) }).observe(cv);
  const puff = document.createElement('canvas'); puff.width = puff.height = 64; { const c = puff.getContext('2d'), a = c.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(140,86,255,.3)'); a.addColorStop(.35, 'rgba(120,60,248,.2)'); a.addColorStop(.7, 'rgba(96,40,225,.06)'); a.addColorStop(1, 'rgba(80,30,200,0)'); c.fillStyle = a; c.fillRect(0, 0, 64, 64) }
  let shown = 0, target = 0, clock = 0, seed = 0; const drops = [];
  const FALL = .62, LIFE = 5.2;
  async function ask() {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 6000);
    try { const r = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}', signal: c.signal }), n = parseInt((await r.json()).result, 16); if (!(n > 0)) throw 0; if (!target || n - shown > 9) shown = n - 1; target = Math.max(target, n); box.classList.add('isLive'); note.textContent = 'Live from Ink’s test network' }
    catch { target = shown; box.classList.remove('isLive'); note.textContent = 'Ink makes a new block every second' }
    clearTimeout(k);
  }
  let poll = 0; const see = on => { clearInterval(poll); if (on) { ask(); if (!still) poll = setInterval(() => { if (!document.hidden) ask() }, 4000) } };
  const say = n => { out.textContent = 'Block ' + n.toLocaleString('en-US') };
  function paint(dt) {
    const Y = H * .34, cx = W / 2; g.clearRect(0, 0, W, H);
    clock += dt;
    if (!still && clock >= 1) { clock %= 1; const live = box.classList.contains('isLive'); if (!live || shown < target) { drops.push({ t: 0, x: Math.sin(++seed * 2.4) * Math.min(64, W * .13), s: seed, n: live ? ++shown : 0 }) } }
    // Water line
    const line = g.createLinearGradient(0, 0, W, 0); line.addColorStop(0, 'rgba(158,112,255,0)'); line.addColorStop(.5, 'rgba(190,160,255,.5)'); line.addColorStop(1, 'rgba(158,112,255,0)');
    const wave = x => { let y = 0; for (const d of drops) { const a = d.t - FALL; if (a <= 0) continue; const r = Math.abs(x - cx - d.x), f = a * 130; y += Math.sin((r - f) * .17) * 5 * Math.exp(-a * 1.5) * Math.exp(-(((r - f) / 46) ** 2)) } return Y + y };
    for (let i = drops.length; i--;) {
      const d = drops[i]; d.t += dt; const a = d.t - FALL, x = cx + d.x;
      if (a > LIFE) { drops.splice(i, 1); continue }
      if (a < 0) { const k = d.t / FALL, y = -8 + (Y + 8) * k * k, s = 3.6, l = 5 + k * 9; g.fillStyle = '#c3a6ff'; g.shadowColor = '#9e70ff'; g.shadowBlur = 14; g.beginPath(); g.moveTo(x, y - l); g.bezierCurveTo(x + s * .5, y - l * .4, x + s, y - s * .3, x + s, y + s * .3); g.arc(x, y + s * .3, s, 0, Math.PI); g.bezierCurveTo(x - s, y - s * .3, x - s * .5, y - l * .4, x, y - l); g.fill(); g.shadowBlur = 0; continue }
      if (d.n) { say(d.n); d.n = 0 }
      // Under water the drop turns into a ring that sinks, opens and curls.
      const fade = Math.min(1, a * 5) * (1 - a / LIFE) ** 1.4, deep = (H - Y) * .6 * (1 - Math.exp(-a * .75)), R = 7 + 30 * Math.sqrt(a);
      g.globalCompositeOperation = 'lighter';
      const N = light ? 44 : 72;
      for (let j = 0; j < N; j++) {
        const q = j / (N - 1), side = j % 2 ? 1 : -1, tail = q < .3, wob = Math.sin(d.s * 3.1 + j * .55 + a * 1.1) + .6 * Math.sin(d.s + j * 1.3 - a * .8);
        let X, V, z; if (tail) { const k = q / .3; X = wob * (2 + a * 2.6) * k; V = deep * k; z = 9 + a * 4 } else { const k = (q - .3) / .7, th = k * (2.4 + a * .95); X = side * R * (1 + .22 * a * .2) * Math.sin(th) * (1 - k * .28) + wob * (1 + a * 2.4); V = deep - R * .55 * (Math.cos(th) - .35) * (1 - k * .3) + wob * (1 + a * 1.9); z = 13 + a * 6.5 * (1 - k * .4) }
        g.globalAlpha = fade * (tail ? .34 : .52); g.drawImage(puff, x + X - z, Y + V - z, z * 2, z * 2);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      // Rings on the surface
      for (let k = 0; k < 3; k++) { const b = a - k * .16; if (b <= 0 || b > 1.9) continue; const r = b * 120; g.strokeStyle = `rgba(200,176,255,${.5 * (1 - b / 1.9) ** 2})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, Y, r, r * .13, 0, 0, 7); g.stroke() }
      if (a < .42) { g.fillStyle = `rgba(210,190,255,${1 - a / .42})`; for (const [v, u] of [[-34, 92], [30, 106], [6, 128]]) { g.beginPath(); g.arc(x + v * a * 2, Y - u * a + 300 * a * a, 1.7, 0, 7); g.fill() } }
    }
    g.strokeStyle = line; g.lineWidth = 1.2; g.beginPath(); for (let x = 0; x <= W; x += 6) x ? g.lineTo(x, wave(x)) : g.moveTo(x, wave(x)); g.stroke();
  }
  if (still) { paint(0); new IntersectionObserver(async (es, o) => { if (es[0].isIntersecting) { o.disconnect(); await ask(); if (target) say(target) } }).observe(box) }
  else run(cv, 0, paint, see);
}

/* ---------- 3. ink that spreads inside a button from the point you touch ---------- */
function buttons() {
  const pour = (e, el) => { const r = el.getBoundingClientRect(); el.style.setProperty('--ix', ((e.clientX ?? r.left + r.width / 2) - r.left) + 'px'); el.style.setProperty('--iy', ((e.clientY ?? r.top + r.height / 2) - r.top) + 'px'); el.style.setProperty('--is', Math.hypot(r.width, r.height) * 2.1 + 'px') };
  for (const el of document.querySelectorAll('.button')) { el.classList.add('inky'); const fill = document.createElement('i'); fill.className = 'inkFill'; fill.setAttribute('aria-hidden', 'true'); el.append(fill); for (const t of ['pointerenter', 'pointerdown']) el.addEventListener(t, e => pour(e, el), { passive: true }) }
}

try { well() } catch { $('.inkWell')?.remove() }
if (!still) {
  buttons();
  try { cloud() } catch { $('.inkCloud')?.remove() }
  requestAnimationFrame(() => document.documentElement.classList.add('inkOn'));
}
