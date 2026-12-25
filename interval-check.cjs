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

 const field=name=>page.locator('#prefs [name='+name+']')
 await page.click('#style')
 await page.locator('#popup [name=font]').selectOption('sans')
 assert((await page.locator('#page').getAttribute('style')).includes('sans-serif'))
 await page.click('#settings')
 assert.equal(await field('font').inputValue(),'sans')
 await page.click('#savingPrefs')
 await field('delay').selectOption('5000')
 await field('interval').selectOption('30000')
 await page.click('#prefClose')
 if(file.includes('resources'))await page.click('#openFile')
 await page.click('#raw')
 await page.clock.install()
 await page.clock.pauseAt(new Date(Date.now()+1500))
 await page.evaluate(()=>{
 const input=document.querySelector('#source')
 input.value='定时检查'
 input.dispatchEvent(new Event('input'))
 })
 await page.clock.fastForward(4970)
 assert((await page.innerText('#save')).includes('暂存'))
 if(file.includes('resources'))assert.equal(await page.evaluate(()=>window.writes.length),0)
 await page.clock.fastForward(60)
 console.log(file,'5s',await page.innerText('#save'))
 if(file.includes('resources'))assert.equal(await page.evaluate(()=>window.writes.length),1)
 await page.evaluate(()=>{
 const src=document.querySelector('#source')
 const tick=()=>{src.value+='字';src.dispatchEvent(new Event('input'))}
 tick()
 window.typing=setInterval(tick,500)
 })
 await page.clock.runFor(30020)
 if(file.includes('resources'))assert.equal(await page.evaluate(()=>window.writes.length),2)
 console.log(file,'30s OK',errors)
 assert.deepEqual(errors,[])
 await page.close()
 }
 }finally{await browser.close()}
})()
