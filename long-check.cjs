require('./test-env.cjs')
const {chromium}=require('playwright')
const path=require('path')
const assert=require('assert')
const url=require('url').pathToFileURL(path.resolve('build/offline.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const page=await browser.newPage({viewport:{width:1360,height:900}})
 page.setDefaultTimeout(20000)
 page.on('pageerror',e=>console.log('error',e.message))
 await page.goto(url)
 await page.evaluate(()=>document.fonts.ready)
 let md=Array.from({length:100},(_,i)=>'## 第'+(i+1)+'节 测试\n\n'+('输入输出接口连接记录。'.repeat(31)+'\n\n').repeat(10)).join('')
 md+='写'.repeat(350000-md.replace(/\s/g,'').length)
 console.log('chars',md.replace(/\s/g,'').length)
 const start=performance.now()
 await page.setInputFiles('#file',{name:'长文.md',mimeType:'text/markdown',buffer:Buffer.from(md)})
 await page.locator('.tiptap h2').nth(99).waitFor({state:'attached'})
 const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 await frames()
 console.log('open',Math.round(performance.now()-start))
 let jump=performance.now()
 if(await page.locator('#outlineTab').count()){
  await page.click('#outlineTab')
  await frames()
  console.log('outline',Math.round(performance.now()-jump))
  jump=performance.now()
  await page.locator('#outline button').nth(88).click()
  await frames()
  console.log('active',await page.locator('#outline [aria-current]').innerText())
 }else await page.locator('.tiptap h2').nth(88).click()
 console.log('jump',Math.round(performance.now()-jump))
 const times=await page.evaluate(async()=>{
  const arr=[]
  for(let i=0;i<20;i++){
   const start=performance.now()
   document.execCommand('insertText',false,'稿')
   await new Promise(requestAnimationFrame)
   arr.push(Math.round(performance.now()-start))
  }
  return arr.sort((a,b)=>a-b)
 })
 console.log('input',times.join(','),'inserted',await page.locator('.tiptap').evaluate(e=>e.textContent.split('稿').length-1))
 }finally{await browser.close()}
})()
