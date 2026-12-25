import {readFileSync,writeFileSync,readdirSync,unlinkSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {transformSync} from 'esbuild';
// The home page uses the terminal's own mask maker, so both always draw the same faces.
{const fx=readFileSync('src/fx.js','utf8'),from=fx.indexOf('// Personal masks.'),to=fx.indexOf('const fxStill=');if(from<0||to<from)throw Error('Mask code missing');
 writeFileSync('public/assets/mask.js','// Made from src/fx.js by scripts/build-terminal.mjs. Change it there.\n'+transformSync(fx.slice(from,to)+'\nexport{maskSvg,maskTone,maskImage};',{minify:true,format:'esm',target:'es2022'}).code)}
// The story page speaks with the terminal's own lines.
{const v=readFileSync('src/mask-voice.js','utf8');writeFileSync('public/assets/mask-voice.js','// Made from src/mask-voice.js by scripts/build-terminal.mjs. Change it there.\n'+transformSync(v+'\nexport{VOICE_MASKS,VOICES,voiceMask,voiceLine};',{minify:true,format:'esm',target:'es2022'}).code)}
// The home page reads a sentence with the terminal's own reader, so both always agree.
{const c=readFileSync('src/command.js','utf8'),to=c.indexOf('/* ---- the panel ---- */');if(to<0)throw Error('Command reader missing');
 writeFileSync('public/assets/home-reader.js','// Made from src/command.js by scripts/build-terminal.mjs. Change it there.\n'+transformSync(c.slice(0,to)+'\nexport{parseCommand};',{minify:true,format:'esm',target:'es2022'}).code)}
const main=readFileSync('src/terminal.js','utf8');
if(main.split('/*@fx*/').length!==2)throw Error('Effects marker missing');
const source=main.replace('/*@fx*/',()=>['fx','mask-rank','bury','mask-voice','voice','chart-lines','galaxy','command','sound-switch'].map(f=>readFileSync(`src/${f}.js`,'utf8')).join('\n')).replace('sound.js?v=0',()=>'sound.js?v='+createHash('sha256').update(readFileSync('public/assets/sound.js')).digest('hex').slice(0,10));
const code=transformSync(source,{minify:true,target:'es2022',legalComments:'none'}).code;
const name='terminal-'+createHash('sha256').update(code).digest('hex').slice(0,16)+'.js';
for(const f of readdirSync('public/assets'))if(/^terminal-[a-f0-9]+\.js$/.test(f))unlinkSync('public/assets/'+f);
writeFileSync('public/assets/'+name,code);
const page=readFileSync('public/terminal.html','utf8');
if(!/terminal-[a-f0-9]+\.js/.test(page))throw Error('Terminal script reference missing');
// Styles get a new address with each change, so a new page never loads with old saved styles.
const css=createHash('sha256').update(readFileSync('public/assets/pro-desk.css')).digest('hex').slice(0,10);
if(!/pro-desk\.css(\?v=[a-f0-9]+)?"/.test(page))throw Error('Terminal styles reference missing');
writeFileSync('public/terminal.html',page.replace(/terminal-[a-f0-9]+\.js/,name).replace(/pro-desk\.css(\?v=[a-f0-9]+)?"/,'pro-desk.css?v='+css+'"'));
console.log(name);

// The same for the home page files.
const stamp=(file,ref)=>{const v=createHash('sha256').update(readFileSync('public/assets/'+ref)).digest('hex').slice(0,10),text=readFileSync(file,'utf8'),next=text.replace(new RegExp(ref.replace('.','\\.')+'\\?v=[a-f0-9]+'),ref+'?v='+v);if(!text.includes(ref+'?v='))throw Error(ref+' reference missing');writeFileSync(file,next)};
stamp('public/assets/home-fx.js','sound.js');stamp('public/assets/home-break.js','sound.js');stamp('public/assets/home-fx.js','home-demo.js');stamp('public/assets/home-fx.js','home-break.js');stamp('public/assets/home-shadow.js','mask.js');stamp('public/assets/home-fx.js','home-shadow.js');stamp('public/assets/graveyard.js','mask.js');stamp('public/graveyard.html','graveyard.js');stamp('public/graveyard.html','graveyard.css');stamp('public/assets/masks.js','masks-config.js');stamp('public/assets/masks.js','masks-early.js');stamp('public/index.html','masks-early.js');stamp('public/masks.html','masks.css');stamp('public/docs.html','docs.css');stamp('public/assets/story.js','mask-voice.js');stamp('public/story.html','story.js');stamp('public/story.html','story.css');stamp('public/weekly.html','weekly.js');stamp('public/assets/own.js','mask-voice.js');stamp('public/own.html','own.js');stamp('public/own.html','own.css');stamp('public/weekly.html','weekly.css');stamp('public/masks.html','masks.js');for(const f of ['about','stats','receipt','feedback','graveyard','masks','story','weekly','own','docs'])stamp(`public/${f}.html`,'page.css');stamp('public/assets/home-more.js','home-reader.js');stamp('public/assets/home-more.js','mask.js');stamp('public/index.html','home-more.js');stamp('public/index.html','home-fx.js');stamp('public/index.html','home-v3.css');stamp('public/index.html','home-ink.js');stamp('public/index.html','home-movers.js');
