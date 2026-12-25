require('./test-env.cjs')
const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const file of ['build/offline.html','build/desktop/resources/app/index.html']){
 const page=await browser.newPage({viewport:{width:1360,height:860}})
 page.setDefaultTimeout(2400)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 if(file.includes('resources'))await page.addInitScript(()=>{
 window.writes=[]
 window.disk=op=>({value:op==='pending'?[]:op==='open'?{name:'test',content:'# Test',kind:'markdown',file:'test.md',path:''}:op==='save'?writes.push(Date.now()):null})
 })
 await page.goto(require('url').pathToFileURL(require('path').resolve(file)).href)
 const width=()=>page.locator('aside').evaluate(a=>a.offsetWidth)
 const grip=await page.locator('#sideGrip').boundingBox()
 await page.mouse.move(grip.x+5,130)
 await page.mouse.down()
 await page.mouse.move(grip.x+150,130,{steps:6})
 await page.mouse.up()
 assert.equal(await width(),393)
 await page.reload()
 assert.equal(await width(),393)
 await page.click('#collapse')
 await page.waitForTimeout(95)
 const x=(await page.locator('aside').boundingBox()).x
 console.log(file,'transition',x)
 assert(x<0&&x>-393)
 await page.waitForTimeout(275)
 await page.click('#expand')
 await page.waitForTimeout(350)
 await page.dblclick('#sideGrip')
 assert.equal(await width(),248)
 if(file.includes('resources'))await page.click('#openFile')
 await page.click('#raw')
 await page.clock.install()
 await page.clock.pauseAt(new Date(Date.now()+1500))
 await page.evaluate(()=>{
 const src=document.querySelector('#source')
 src.value='测试保存'
 src.dispatchEvent(new Event('input'))
 })
 await page.clock.fastForward(650)
 console.log('pause',await page.innerText('#save'))
 await page.evaluate(()=>{
 const src=document.querySelector('#source')
 const tick=()=>{src.value+='字';src.dispatchEvent(new Event('input'))}
 tick()
 window.typing=setInterval(tick,500)
 })
 await page.clock.runFor(120050)
 console.log('continuous',await page.innerText('#save'),await page.evaluate(()=>window.writes?.length))
 assert.deepEqual(errors,[])
 await page.close()
 }
 }finally{await browser.close()}
})()
