require('./test-env.cjs')
const fs=require('fs')
const dest='build/desktop/resources/app/'
const runner=fs.readFileSync('verify-main.cjs','utf8')
.replace("require('./build/desktop/resources/app/main.cjs')","require('./production.cjs')")
.replace("const bytes=await (await fetch(pic.src)).arrayBuffer()","const canvas=document.createElement('canvas');canvas.width=10;canvas.height=10;const bytes=await (await new Promise(r=>canvas.toBlob(r))).arrayBuffer()")
.replace("console.log('image',","console.log('image',")
fs.copyFileSync('main.cjs',dest+'production.cjs')
fs.writeFileSync(dest+'main.cjs',runner)
try{
 const res=require('child_process').spawnSync('build/desktop/墨页.exe',process.argv.slice(2),{timeout:12500,windowsHide:true})
 console.log(res.stdout.toString().slice(-265),res.stderr.toString().slice(-170))
}finally{
 fs.copyFileSync('main.cjs',dest+'main.cjs')
 fs.unlinkSync(dest+'production.cjs')
}
