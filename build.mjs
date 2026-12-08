import {build} from 'esbuild';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const preview=process.env.SURVEY_PREVIEW === '1';
const out=preview?'preview':'docs';
const api=preview?'https://preview.invalid':process.env.SURVEY_API_URL;
if(!api || !api.startsWith('https://')) throw new Error('Set SURVEY_API_URL to the deployed Cloudflare Worker URL');
fs.mkdirSync(out,{recursive:true});
fs.cpSync('public',out,{recursive:true});
await build({entryPoints:['src/main.tsx'],bundle:true,minify:true,outfile:out+'/app.js',jsx:'automatic',define:{SURVEY_PREVIEW:JSON.stringify(preview),SURVEY_API:JSON.stringify(api),'process.env.NODE_ENV':'"production"'},loader:{'.webp':'file','.svg':'file'},external:['./brand/*']});
fs.writeFileSync(out+'/index.html','<!doctype html><html lang="zh-HK"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="揀出你最需要的 Aimeee 功能，一起設計更輕鬆的日常。"><title>Aimeee｜媽媽功能心願單</title><link rel="stylesheet" href="./app.css"></head><body><div id="root"></div><script type="module" src="./app.js"></script></body></html>');
fs.writeFileSync(out+'/.nojekyll','');

const version=createHash('sha256').update(fs.readFileSync(out+'/app.js')).update(fs.readFileSync(out+'/app.css')).digest('hex').slice(0,12);
fs.writeFileSync(out+'/index.html',fs.readFileSync(out+'/index.html','utf8').replace('./app.js','./app.js?v='+version).replace('./app.css','./app.css?v='+version));
