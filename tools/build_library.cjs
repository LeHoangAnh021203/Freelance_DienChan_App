// Run from the repo root with three@0.160.0 acorn@8 and esbuild@0.25.12 on NODE_PATH.
const fs=require('node:fs'),path=require('node:path');
const modules=path.dirname(path.dirname(path.dirname(require.resolve('three'))));
const english=require('./english_library.cjs');
for (const en of [false,true]) {
const read=name=>{
 const source=fs.readFileSync('web-3d/'+name,'utf8');
 return en ? english(name, source) : source;
};
const bundle=require('esbuild').buildSync({
  stdin:{contents:read('app.js'),resolveDir:path.resolve('web-3d'),sourcefile:'app.js'},bundle:true,minify:true,format:'esm',
  nodePaths:[modules],write:false
}).outputFiles[0].text;
// Delay startup until Flutter supplies the route and the local profile.
// Keep the standalone site's storage independent.
const start=`
window.startLibrary = async function(config){
 if(window.libraryStarted)return;
 window.libraryStarted=true;
 window.flutterLibrary=config;
 ${bundle}
};
window.addEventListener('message', e=>{
 if(e.source===parent && e.origin===location.origin && e.data?.type==='startLibrary')
   window.startLibrary(e.data.config);
});
`;
let html=read('index.html')
 .replace(/<link [^>]*fonts.googleapis.com[^>]*>/g,'')
 .replace(/<script type="importmap">.*?<\/script>/,'')
 .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,name)=>'<script>'+read(name)+'</script>')
 .replace('<script type="module" src="app.js"></script>',()=>'<script>'+start.replaceAll('</script','<\\/script')+'</script>')
 .replace('</head>',()=>'<style>.app-home nav{display:none!important}[data-lam="chinh"]{display:none!important}</style><!-- '+fs.readFileSync(path.join(modules,'three/LICENSE'),'utf8')+' --></head>');
for(const name of fs.readdirSync('web-3d').filter(n=>n.endsWith('.jpg'))){
 html=html.replaceAll(name,'data:image/jpeg;base64,'+fs.readFileSync('web-3d/'+name).toString('base64'));
}
fs.writeFileSync(en?'mobile/assets/models/library_en.html':'mobile/assets/models/library.html',html);

// Web serves the controls first. Native webviews retain the single offline file.
const out='mobile/web/interactive';
fs.mkdirSync(out,{recursive:true});
const build=(options)=>require('esbuild').buildSync({
 bundle:true,write:false,minify:true,nodePaths:[modules],...options
}).outputFiles[0].text;
const scene=build({entryPoints:['web-3d/mat3d.js'],globalName:'DienChanScene',format:'iife'});
const lazyScene=`
async function taoCanh(...args) {
  if (!window.DienChanScene) {
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      const timer=setTimeout(()=>reject(Error('3D timeout')),30000);
      script.src='scene.js';
      script.onload=()=>{clearTimeout(timer);resolve()};
      script.onerror=()=>{clearTimeout(timer);reject(Error('3D download failed'))};
      document.head.append(script);
    });
  }
  return window.DienChanScene.taoCanh(...args);
}`;
const controls=build({format:'esm',stdin:{
 contents:read('app.js').replace("import { taoCanh } from './mat3d.js';", ()=>lazyScene),
 sourcefile:'app.js',resolveDir:path.resolve('web-3d')
}});
const license=fs.readFileSync(path.join(modules,'three/LICENSE'),'utf8');
fs.writeFileSync(out+'/scene.js', '/*'+license+'*/\n'+read('khuon-mat.js')+'\n'+read('ban-tay.js')+'\n'+scene);
let shell=read('index.html')
 .replace('<head>','<head><base href="/interactive/">')
 .replace(/<link [^>]*fonts.googleapis.com[^>]*>/g,'')
 .replace(/<script type="importmap">.*?<\/script>/,'')
 .replace(/<script src="([\w-]+\.js)"><\/script>/g,(_,name)=>
    ['khuon-mat.js','ban-tay.js'].includes(name)?'':'<script>'+read(name)+'</script>')
 .replace('<script type="module" src="app.js"></script>',()=>'<script>'+start.replace(bundle,()=>controls).replaceAll('</script','<\\/script')+'</script>')
 .replace('</head>', '<style>.app-home nav,[data-lam="chinh"]{display:none!important}</style></head>');
for(const name of fs.readdirSync('web-3d').filter(n=>n.endsWith('.jpg'))){
 fs.copyFileSync('web-3d/'+name,out+'/'+name);
}
fs.writeFileSync(out+(en?'/en.html':'/index.html'),shell);
}
