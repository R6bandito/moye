require('./test-env.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 for(const name of ['build/offline.html','build/desktop/resources/app/index.html']){
 const p=await b.newPage({viewport:{width:1320,height:900}})
 p.setDefaultTimeout(2500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(require('url').pathToFileURL(require('path').resolve(name)).href)
 await p.click('#themeToggle')
 await p.waitForSelector('#themeToggle .lucide-sun')
 await p.evaluate(()=>document.fonts.ready)
 if(name.endsWith('.html')&&!name.endsWith('index.html'))await p.screenshot({path:'build/test-output/墨页夜间.png'})
 await p.click('#snowToggle')
 await p.reload()
 assert(await p.isHidden('#snow'))
 assert(await p.isVisible('html.night .tiptap'))
 await p.click('#settings')
 await p.check('input[name=snow]')
 assert.equal(await p.getAttribute('#snowToggle','aria-pressed'),'true')
 await p.keyboard.press('Escape')
 await p.click('#raw')
 console.log(name,await p.locator('#source').evaluate(e=>getComputedStyle(e).backgroundColor))
 await p.click('#themeToggle')
 await p.reload()
 assert(await p.isVisible('#themeToggle .lucide-moon'))
 assert.deepEqual(errors,[])
 }
 }finally{await b.close()}
})()
