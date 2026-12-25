const {app,dialog}=require('electron')
const path=require('path'),fs=require('fs')
fs.mkdirSync('build/test-fixtures',{recursive:true})
fs.mkdirSync('build/test-output',{recursive:true})
app.setPath('userData',fs.mkdtempSync(path.resolve('build/test-fixtures/.trial-')))
const dir=app.getPath('userData')
const file=path.join(dir,'test.md')
dialog.showSaveDialogSync=()=>file
dialog.showOpenDialogSync=()=>[file]
app.on('browser-window-created',(_,win)=>{
 const web=win.webContents
 web.on('console-message',(e,d)=>{if(d.level==='error')console.log(d.message.slice(0,140))})
 web.once('did-finish-load',async()=>{
 const run=fn=>web.executeJavaScript('('+fn.toString()+')()',true)
 try{
 await new Promise(r=>setTimeout(r,500))
 await web.capturePage().then(img=>fs.writeFileSync('build/test-output/初版预览.png',img.toPNG()))
 console.log(await run(()=>{
  window.alert=msg=>console.error(msg)
  const el=id=>document.getElementById(id)
  const count=()=>document.querySelectorAll('.katex').length
  el('raw').click()
  const md=el('source').value
  el('raw').click()
  el('insert').click()
  Array.from(el('popup').children).find(b=>b.innerText.includes('独立公式')).click()
  document.querySelector('dialog textarea').value='x^2'
  document.querySelector('.confirm').click()
  return [md.slice(0,230),count(),document.querySelector('blockquote').outerHTML,document.querySelector('figure img').naturalWidth]
 }))
 await run(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true})))
 console.log('saved',fs.existsSync(file))
 console.log(await run(async()=>{
 const pic=document.querySelector('figure img')
 pic.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true}))
 const menu=document.querySelector('#popup').innerText
 const bytes=await (await fetch(pic.src)).arrayBuffer()
 const dt=new DataTransfer()
 dt.items.add(new File([bytes],'demo.png',{type:'image/png'}))
 document.querySelector('#photo').files=dt.files
 document.querySelector('#photo').dispatchEvent(new Event('change'))
 return menu
 }))
 await new Promise(r=>setTimeout(r,1000))
 console.log('image',fs.readFileSync(file,'utf8').includes('images/'))
 console.log(await run(()=>{
 document.querySelector('#newDoc').click()
 document.querySelector('#openFile').click()
 return [document.querySelectorAll('blockquote[data-notice]').length,document.querySelectorAll('.katex').length,document.querySelectorAll('table').length]
 }))
 }catch(e){console.log(e.message)}finally{app.exit()}
 })
})
require('./build/desktop/resources/app/main.cjs')
