const fs=require('fs')
const root='build/desktop/resources/app/'
const read=name=>fs.readFileSync(root+name,'utf8')
const png='data:image/png;base64,'+fs.readFileSync(root+'chart.png').toString('base64')
const html=read('index.html')
 .replace(/<meta http-equiv="Content-Security-Policy"[^>]+>/,'')
 .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
  const style=read(file).replace(/url\(\.\/(.*?\.woff2)\).*?;/g,(_,font)=>
   'url(data:font/woff2;base64,'+fs.readFileSync(root+font).toString('base64')+') format("woff2");')
  return '<style>'+style+'</style>'
 })
 .replace('<script src="app.js"></script>',()=>'<script>'+read('app.js').replaceAll('</script','<\\/script').replaceAll('chart.png',png)+'</script>')
fs.writeFileSync('build/offline.html',html)
