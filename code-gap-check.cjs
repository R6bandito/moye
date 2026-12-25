require('./test-env.cjs')
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 for(const file of ['build/offline.html','build/desktop/resources/app/index.html']){
 const p=await b.newPage()
 p.setDefaultTimeout(3200)
 await p.goto(require('url').pathToFileURL(require('path').resolve(file)).href)
 await p.click('#themeToggle')
 const block=p.locator('.code-panel').first()
 const lang=block.locator('select')
 const check=async()=>{
 const state=await block.evaluate(el=>[el.querySelector('pre').offsetHeight,el.querySelector('.diagram-view').offsetHeight,el.scrollHeight-el.querySelector('pre').offsetHeight-el.querySelector('.code-tools').offsetHeight])
 console.log(file,state)
 if(!process.argv[2]){assert(state[0]>0);assert.equal(state[1],0);assert(state[2]<2)}
 }
 await check()
 if(!process.argv[2]){
 await lang.selectOption('mermaid')
 assert(await block.locator('pre').isHidden())
 assert(await block.locator('.diagram-view').isVisible())
 await lang.selectOption('c')
 await check()
 await p.click('#themeToggle')
 await check()
 }
 await p.close()
 }
 }finally{await b.close()}
})()
