import {build} from 'esbuild';import {readFileSync,writeFileSync} from 'fs';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',charset:'utf8'});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const css=readFileSync('src/style.css','utf8');
writeFileSync('index.html',readFileSync('src/template.html','utf8').replace('/*CSS*/',()=>css).replace('/*JS*/',()=>js));
console.log('index.html',(readFileSync('index.html').length/1024).toFixed(0)+' KB');
