import { build } from 'esbuild';

await build({ entryPoints:['server/api.mjs'], outfile:'cloudflare/api-bundle.mjs', bundle:true, format:'esm', platform:'node', target:'es2022', minify:true, legalComments:'none', external:['node:*'], banner:{js:'import {createRequire as __r} from "node:module"; const require = __r("/worker.js");'} });
console.log('Built cloudflare/api-bundle.mjs');
