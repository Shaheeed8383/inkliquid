import {randomBytes} from 'node:crypto';
const stores=new Map();
export function getStore(config){
const name=typeof config==='string'?config:config.name;
if(!stores.has(name))stores.set(name,new Map());
const m=stores.get(name);
return {
async get(k){return structuredClone(m.get(k)?.data??null)},
async getWithMetadata(k){return structuredClone(m.get(k)??null)},
async setJSON(k,data,o={}){if(o.onlyIfNew&&m.has(k)||o.onlyIfMatch&&o.onlyIfMatch!==m.get(k)?.etag)return {modified:false};
const etag=randomBytes(10).toString('hex');m.set(k,{data:structuredClone(data),etag});return {modified:true,etag}},
async delete(k){m.delete(k)},
async all(){return new Map([...m].sort(([a],[b])=>a<b?-1:1).map(([k,v])=>[k,structuredClone(v.data)]))},
async *list(){yield {blobs:[...m.keys()].map(key=>({key}))}}
}}


