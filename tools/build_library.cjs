// Run from the repo root with three@0.160.0 and esbuild@0.25.12 on NODE_PATH.
const fs=require('node:fs'),path=require('node:path');
const modules=path.dirname(path.dirname(path.dirname(require.resolve('three'))));
const read=name=>fs.readFileSync('web-3d/'+name,'utf8');
const bundle=require('esbuild').buildSync({
  entryPoints:['web-3d/app.js'],bundle:true,minify:true,format:'esm',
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
fs.writeFileSync('mobile/assets/models/library.html',html);
