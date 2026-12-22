/* ---------- sound switch: the sounds live in /assets/sound.js, shared with the home page ---------- */
let sfx=null;
import('/assets/sound.js?v=0').then(m=>{sfx=m;m.button($('soundBtn'));const show=()=>$('snd').checked=m.on();addEventListener('sl-sound',show);show();$('snd').onchange=()=>m.set($('snd').checked)}).catch(()=>{});
