const fs=require('fs')
const path=require('path')
const dest=process.env.MOYE_BUILD_DIR||'build/desktop/resources/app'
fs.mkdirSync(dest,{recursive:true})
for(const name of ['main.cjs','preload.cjs','packaging/chart.png','packaging/moye.ico'])fs.copyFileSync(name,path.join(dest,path.basename(name)))
fs.writeFileSync(dest+'/package.json',JSON.stringify({name:'moye',version:process.env.MOYE_VERSION||require('./package.json').version,main:'main.cjs'}))
const runtime=['node_modules/mermaid/dist/mermaid.min.js','diagram-frame.js'].map(file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')).join('\n;')
const hash=require('node:crypto').createHash('sha256').update(runtime).digest('base64')
fs.copyFileSync('node_modules/mermaid/LICENSE',dest+'/mermaid-license.txt')
fs.copyFileSync('node_modules/yaml/LICENSE',dest+'/yaml-license.txt')
const js=require('esbuild').buildSync({entryPoints:['app.js'],define:{__DIAGRAM_JS__:JSON.stringify(runtime),__DIAGRAM_HASH__:JSON.stringify(hash)},bundle:true,minify:true,write:false}).outputFiles[0].text
const css=require('esbuild').buildSync({entryPoints:['node_modules/katex/dist/katex.min.css'],bundle:true,loader:{'.woff2':'dataurl','.ttf':'dataurl','.woff':'dataurl'},minify:true,write:false}).outputFiles[0].text
const fonts=['noto-serif-sc','source-serif-4']
for(const name of fonts){
 const dir='node_modules/@fontsource/'+name
 const style=fs.readFileSync(dir+'/'+(name==='noto-serif-sc'?'400':'latin-400')+'.css','utf8')
 fs.mkdirSync(dest+'/files',{recursive:true})
 for(const [,file] of style.matchAll(/url\(\.\/files\/(.*?)\)/g))fs.copyFileSync(dir+'/files/'+file,dest+'/files/'+file)
 fs.copyFileSync(dir+'/LICENSE',dest+'/'+name+'.txt')
 fs.writeFileSync(dest+'/'+name+'.css',style)
}
fs.writeFileSync(dest+'/app.js',js)
fs.writeFileSync(dest+'/math.css',css)
fs.writeFileSync(dest+'/index.html',fs.readFileSync('shell.html','utf8')
 .replace('<style>', '<meta http-equiv="Content-Security-Policy" content="default-src &#39;self&#39;; script-src &#39;self&#39; &#39;sha256-'+hash+'&#39;; frame-src &#39;self&#39; about:; style-src &#39;self&#39; &#39;unsafe-inline&#39;; media-src file:; img-src file: data:; font-src file: data:; object-src &#39;none&#39;;"><link rel="stylesheet" href="math.css"><link rel="stylesheet" href="noto-serif-sc.css"><link rel="stylesheet" href="source-serif-4.css"><style>')
 .replace('<script>/*bundle*/</script>','<script src="app.js"></script>'))
