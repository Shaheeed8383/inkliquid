// "Who are you in the shadow?" A visitor's name becomes a mask, the mask stamps their demo trade,
// and both go on a card they can save. The name never leaves this page: it is not sent or stored.
import { maskSvg as svgOf, maskTone as toneOf, maskImage as imageOf } from '/assets/mask.js?v=69a8667a9e';
// A small surprise: these names show their own picture. It only appears in this browser, never on the leaderboard.
const FACES = { ARJUN: ['/assets/mask-arjun.webp', '#a47bff'], MABEL: ['/assets/mask-mabel.webp', '#c05cff'], CAMPBELL: ['/assets/mask-campbell.webp', '#8f6bff'], REGAN: ['/assets/mask-regan.webp', '#b9b4ff'], SERGIO: ['/assets/mask-sergio.webp', '#d07bff'] };
const faceOf = n => { const k = String(n).trim().toUpperCase(); return Object.hasOwn(FACES, k) ? FACES[k] : null };
const maskTone = n => faceOf(n)?.[1] || toneOf(n);
const maskSvg = (n, size) => { const f = faceOf(n); return f ? `<svg class="maskId" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><image href="${f[0]}" width="100" height="100"/></svg>` : svgOf(n, size) };
async function maskImage(n, size) { const f = faceOf(n); if (!f) return imageOf(n, size); const i = new Image(); i.src = f[0]; await i.decode(); return i }
const SITE = 'inkliquid.xyz', FIG = { w: 1536, h: 1024 };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const cleanName = s => String(s).normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18);
const money = v => (v < 0 ? '−' : '+') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const wait = ms => new Promise(r => setTimeout(r, ms));

const VERT = `#version 300 es
in vec2 a,b;in vec3 ca,cb;in float s;uniform float t,size;uniform vec2 mid,box;out vec4 c;
void main(){
 // Each grain leaves at its own moment, swirls once round the centre, and lands.
 float k=clamp((t-s*.3)/.62,0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);
 float air=sin(k*3.14159),ang=s*47.+k*2.4;
 vec2 p=mix(a,b,k),d=p-mid;float turn=air*(.55+s*.8);
 d=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*d*(1.+air*(.18+.5*fract(s*13.7)));
 p=mid+d+vec2(cos(ang),sin(ang))*air*box.y*.05;
 gl_Position=vec4(p/box*2.-1.,0.,1.);gl_Position.y*=-1.;gl_PointSize=size*(1.+air*(.4+fract(s*7.)));
 float seen=smoothstep(0.,.1,t)*(1.-smoothstep(.9,1.,t));
 c=vec4(mix(ca,cb,k)*(1.+air*.9),1.)*seen*mix(.9,.62,air);
}`, FRAG = `#version 300 es
precision mediump float;in vec4 c;out vec4 o;void main(){float d=length(gl_PointCoord-.5);o=c*smoothstep(.5,.12,d);}`;

// Bright points of a picture, in random order.
function grains(draw, w, h, n) {
  const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h);
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g);
  const d = g.getImageData(0, 0, c.width, c.height).data, all = [];
  for (let y = 0; y < c.height; y += 1) for (let x = (y & 1); x < c.width; x += 2) { const i = (y * c.width + x) * 4, l = Math.max(d[i], d[i + 1], d[i + 2]) * d[i + 3] / 255; if (l > 26) all.push(i, l) }
  const out = new Float32Array(n * 5), total = all.length / 2; if (!total) return out;
  for (let k = 0; k < n; k++) {
    // Brighter places get more grains.
    let j = 0; for (let tries = 0; tries < 6; tries++) { j = Math.floor(Math.random() * total) * 2; if (Math.random() * 150 < all[j + 1]) break }
    const i = all[j], q = i / 4; out.set([q % c.width, Math.floor(q / c.width), d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], k * 5);
  }
  return out;
}
function particles(host, box, from, to, mid, light, ms) {
  const cv = document.createElement('canvas'), r = Math.min(devicePixelRatio || 1, light ? 1.5 : 2);
  cv.className = 'grains'; cv.setAttribute('aria-hidden', 'true'); cv.width = Math.round(box.w * r); cv.height = Math.round(box.h * r);
  cv.style.cssText = `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px`;
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s) }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null; gl.useProgram(prog);
  const n = from.length / 5, seeds = Float32Array.from({ length: n }, () => Math.random());
  const feed = (data, list, stride) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); for (const [name, size, off] of list) { const at = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, off * 4) } };
  feed(from, [['a', 2, 0], ['ca', 3, 2]], 5); feed(to, [['b', 2, 0], ['cb', 3, 2]], 5); feed(seeds, [['s', 1, 0]], 1);
  const u = k => gl.getUniformLocation(prog, k); gl.uniform2f(u('box'), box.w, box.h); gl.uniform2f(u('mid'), mid[0], mid[1]); gl.uniform1f(u('size'), (light ? 2.3 : 2) * r);
  const T = u('t'); gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); host.append(cv);
  return new Promise(done => {
    const end = () => { cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); done() }; let t0 = 0;
    const step = now => { t0 ||= now; const t = Math.min(1, (now - t0) / ms); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(T, t); gl.drawArrays(gl.POINTS, 0, n); t < 1 && cv.isConnected ? requestAnimationFrame(step) : end() };
    requestAnimationFrame(step); setTimeout(() => cv.isConnected && end(), ms + 4000);
  });
}

export function mountShadow({ still, light, sound }) {
  const $ = s => document.querySelector(s), art = $('.heroArt'), frame = $('.archFrame'), form = $('.who');
  if (!form || !frame) return;
  const input = form.querySelector('input'), say = $('.whoSay'), act = $('.whoAct');
  let name = '', trade = null, busy = false, shut = 0;

  async function reveal(next) {
    if (busy) return; busy = true; form.classList.add('busy');
    const old = frame.querySelector('.myMask'), W = frame.clientWidth, H = frame.clientHeight, S = Math.min(W * .98, H * .8);
    const face = document.createElement('div'), tone = maskTone(next); face.className = 'myMask'; face.style.setProperty('--tone', tone); face.innerHTML = maskSvg(next, 100);
    const svg = face.querySelector('svg'); svg.setAttribute('width', S); svg.setAttribute('height', S);
    try {
      const [img, was] = await Promise.all([maskImage(next, Math.round(S)), old ? maskImage(name, Math.round(S)) : frame.querySelector('img')]);
      frame.mine = img.src;
      let flight = null;
      if (!still) {
        frame.scrollIntoView({ block: innerWidth <= 760 ? 'center' : 'nearest', behavior: 'smooth' }); if (innerWidth <= 760) await wait(380);
        const f = frame.getBoundingClientRect(), a = art.getBoundingClientRect(), side = Math.min(W * .45, f.left, document.documentElement.clientWidth - f.right), up = H * .16;
        const box = { x: f.left - a.left - side, y: f.top - a.top - up, w: W + side * 2, h: H + up * 2 }, n = light ? 6500 : 17000;
        const mine = i => g => g.drawImage(i, side + (W - S) / 2, up + (H - S) / 2 - H * .02, S, S);
        const hero = g => { const h = H / .97, w = h * FIG.w / FIG.h; g.beginPath(); g.rect(side, up, W, H); g.clip(); g.drawImage(was, side + W / 2 - w / 2, up + H / 2 - h * .495, w, h) };
        flight = particles(art, box, grains(old ? mine(was) : hero, box.w, box.h, n), grains(mine(img), box.w, box.h, n), [box.w / 2, up + H * .46], light, 2500);
      }
      name = next; frame.append(face); frame.classList.add('isMine'); if (old) { old.classList.remove('on'); setTimeout(() => old.remove(), 700) }
      sound()?.play('crack', .3);
      if (flight) { setTimeout(() => face.classList.add('on'), 1900); await flight } else { void face.offsetWidth; face.classList.add('on') }
      sound()?.play('seal');
      say.textContent = `This is ${name}.`; form.hidden = true; act.hidden = false; tell(); if (innerWidth > 760) act.querySelector('button').focus({ preventScroll: true });
    } catch { say.textContent = 'Your mask could not be made. Please try again.' }
    busy = false; form.classList.remove('busy');
  }
  const tell = () => { act.querySelector('[data-next]').textContent = trade ? 'Get my card' : 'Now make a trade'; const b = $('.demoMask'); if (b) b.remove(); const bar = $('.demoTag'); if (bar && name) bar.insertAdjacentHTML('beforebegin', `<span class="demoMask">${maskSvg(name, 24)}<b>${esc(name)}</b></span>`) };
  form.addEventListener('submit', e => { e.preventDefault(); const n = cleanName(input.value); if (!n) { say.textContent = 'Type any name first.'; return input.focus() } say.textContent = ''; input.blur(); reveal(n) });
  act.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rename !== undefined) { act.hidden = true; form.hidden = false; say.textContent = ''; input.select(); input.focus() }
    else if (b.dataset.save !== undefined || trade) card();
    else $('#demo').scrollIntoView({ block: innerWidth <= 760 ? 'start' : 'center', behavior: still ? 'auto' : 'smooth' });
  });

  /* ---- the demo trade ---- */
  addEventListener('sl-demo-ready', tell);
  addEventListener('sl-demo', async e => {
    trade = e.detail; if (name) tell(); const run = ++shut;
    if (!name || trade.liq) return;
    if (!still) { stamp(); await wait(3500) }
    if (run === shut && !document.hidden && $('[data-card]')) card();
  });
  addEventListener('sl-demo-again', () => { shut++; $('#shSeal')?.remove() });
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-card]')) return; shut++; $('#shSeal')?.remove();
    if (name) return card();
    form.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); say.textContent = 'Type any name, and your mask will sign this trade.'; input.focus({ preventScroll: true });
  });
  function stamp() {
    $('#shSeal')?.remove(); const t = trade, up = t.net >= 0, box = document.createElement('div'); box.id = 'shSeal'; box.setAttribute('aria-hidden', 'true'); box.style.setProperty('--tone', maskTone(name));
    box.innerHTML = `<div class="sfStage"><div class="sfPaper"><div class="sfPanel sfTop"><div class="sfFace"><small>Demo receipt</small><small>${esc(name)}</small></div><i></i></div><div class="sfPanel sfMid"><div class="sfFace"><b>${t.coin}-USD</b><span>${t.side > 0 ? 'Long' : 'Short'} ${t.lev}×</span><strong class="${up ? 'up' : 'dn'}">${money(t.net)}</strong></div></div><div class="sfPanel sfLow"><div class="sfFace"><span>Entry <b>${t.from}</b></span><span>Exit <b>${t.to}</b></span></div><i></i></div></div><div class="sfRing"></div><div class="sfSeal">${maskSvg(name, 58)}</div>${Array.from({ length: 14 }, (_, i) => `<em style="--a:${i * 25.7}deg;--d:${70 + i * 37 % 52}px"></em>`).join('')}</div><p><b>Stamped by ${esc(name)}</b><span>A demo. Real receipts are made in the terminal.</span></p>`;
    document.body.append(box); setTimeout(() => box.isConnected && sound()?.play('seal'), 1800); setTimeout(() => box.remove(), 3700);
  }

  /* ---- the card ---- */
  async function draw() {
    const c = document.createElement('canvas'), W = c.width = 1200, H = c.height = 630, g = c.getContext('2d'), tone = maskTone(name), t = trade;
    const [face, logo] = await Promise.all([maskImage(name, 900), new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = '/assets/logo-transparent.webp' }), ...['300 80px Manrope', 'italic 300 80px Manrope', '400 20px Inter', '400 20px "JetBrains Mono"'].map(f => document.fonts.load(f).catch(() => { }))]);
    g.fillStyle = '#070709'; g.fillRect(0, 0, W, H);
    const glow = (x, y, r, col, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, col + a); l.addColorStop(1, col + '00'); g.fillStyle = l; g.fillRect(0, 0, W, H) };
    glow(880, 320, 460, tone, '4d'); glow(200, 0, 620, '#7d57c8', '22');
    g.strokeStyle = tone + '55'; g.lineWidth = 1.5; g.beginPath(); g.arc(880, 310, 262, 0, 7); g.stroke(); g.setLineDash([2, 12]); g.strokeStyle = tone + '99'; g.beginPath(); g.arc(880, 310, 280, 0, 7); g.stroke(); g.setLineDash([]);
    if (face) g.drawImage(face, 670, 92, 420, 420);
    if (logo) { const h = 38, w = h * logo.width / logo.height; g.drawImage(logo, 70, 58, w, h); g.fillStyle = '#ece8f2'; g.font = '500 17px Inter,sans-serif'; g.letterSpacing = '6px'; g.fillText('INK LIQUID', 70 + w + 16, 84); g.letterSpacing = '0px' }
    const fit = (text, font, size, max) => { do { g.font = font.replace('$', size); size -= 2 } while (g.measureText(text).width > max && size > 24) };
    g.fillStyle = '#ece8f2'; fit(name, '300 $px Manrope,Georgia,serif', 92, 530); g.fillText(name, 68, 236);
    g.fillStyle = '#cdbdf2'; g.font = 'italic 300 50px Manrope,Georgia,serif'; g.fillText('I entered the shadow.', 70, 300);
    if (t) {
      g.fillStyle = t.net >= 0 ? '#7fd8b0' : '#f08a8a'; g.font = '400 64px "JetBrains Mono",monospace'; g.fillText(money(t.net), 68, 420);
      g.fillStyle = '#b4aec0'; g.font = '400 22px Inter,sans-serif'; g.fillText(`${t.coin} ${t.side > 0 ? 'long' : 'short'} ${t.lev}×${t.liq ? ' · liquidated' : ''} · Demo trade, practice money`, 70, 462);
    } else { g.fillStyle = '#b4aec0'; g.font = '400 24px Inter,sans-serif'; g.fillText('Free paper trading. Private by default.', 70, 372) }
    g.fillStyle = '#958ea3'; g.font = '400 18px "JetBrains Mono",monospace'; g.fillText(SITE, 70, 566);
    return c;
  }
  let shown = null;
  async function card() {
    if (shown) return; const d = shown = document.createElement('dialog'); d.className = 'shCard'; d.setAttribute('aria-label', 'Your shadow card');
    d.innerHTML = `<button type="button" class="shX" aria-label="Close">×</button><div class="shPic"></div><div class="shGo"><button type="button" class="button buttonOutline" data-k="save">Save picture</button><button type="button" class="button buttonOutline" data-k="post">Post on X</button><a class="button buttonPrimary" href="/terminal">Enter the terminal <span aria-hidden="true">→</span></a></div><p>${trade ? 'This was a demo trade with practice money. ' : ''}In the terminal your mask changes every day, to protect your privacy.</p>`;
    d.addEventListener('close', () => { d.remove(); shown = null }); d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shX')) d.close() });
    document.body.append(d); d.showModal();
    try {
      const c = await draw(), blob = await new Promise(r => c.toBlob(r, 'image/png')), url = URL.createObjectURL(blob), file = new File([blob], 'my-shadow.png', { type: 'image/png' }), img = new Image();
      img.src = url; img.alt = `Shadow card for ${name}${trade ? `, demo trade ${money(trade.net)}` : ''}`; d.querySelector('.shPic').append(img); d.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 4000));
      const text = trade ? `I entered the shadow as ${name}. My demo trade: ${money(trade.net)} on ${trade.coin}.` : `I entered the shadow as ${name}.`, share = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] });
      const post = d.querySelector('[data-k=post]'); if (share) post.textContent = 'Share';
      const save = () => { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click() };
      d.querySelector('[data-k=save]').onclick = save;
      post.onclick = () => { if (share) return navigator.share({ files: [file], text: `${text} https://${SITE}` }).catch(() => { }); save(); d.querySelector('p').textContent = 'Your picture was saved. Add it to your post on X.'; open('https://x.com/intent/post?' + new URLSearchParams({ text, url: 'https://' + SITE }), '_blank', 'noopener') };
    } catch { d.querySelector('.shPic').textContent = 'The card could not be drawn. Please try again.' }
  }
  tell();
}
