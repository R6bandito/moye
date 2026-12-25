const fs=require('fs')
fs.mkdirSync('build',{recursive:true})
const js=require('esbuild').buildSync({entryPoints:['app.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
function embedFont(name,variant){
 const dir='node_modules/@fontsource/'+name+'/'
 const css=fs.readFileSync(dir+variant+'.css','utf8')
 const license=fs.readFileSync(dir+'LICENSE','utf8')
 return '/* '+license+' */\n'+css.replace(/url\(\.\/(.*?\.woff2)\).*?;/g,(_,file)=>
  'url(data:font/woff2;base64,'+fs.readFileSync(dir+file).toString('base64')+') format("woff2");')
}
const fonts=embedFont('noto-serif-sc','400')+embedFont('source-serif-4','latin-400')
const html=fs.readFileSync('shell.html','utf8')
 .replace('<style>',()=>'<style>'+fonts)
 .replace('/*bundle*/',()=>js.replaceAll('</script','<\\/script'))
fs.writeFileSync('build/technical.html',html)
