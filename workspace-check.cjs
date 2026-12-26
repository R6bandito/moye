require('./test-env.cjs')
const {chromium}=require('playwright')
const assert=require('assert')
const path=require('path'),url=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const name of ['build/offline.html','build/desktop/resources/app/index.html']){
 const p=await browser.newPage()
 p.setDefaultTimeout(2000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 if(name.endsWith('index.html'))await p.addInitScript(()=>{window.disk=op=>{
 if(op==='pending')return {value:[]}
 if(op==='folder')return {value:['A','B','C'].map((id,i)=>({name:id,file:id+'.md',path:i===2?'root/xyz':'root/x',root:'root',content:'# '+id,kind:'markdown'}))}
 throw Error('Unexpected write '+op)
 }})
 await p.goto(url.pathToFileURL(path.resolve(name)).href)
 const select=label=>p.locator('#tree .tree-row>button:first-child').filter({hasText:label}).first()
 const remove=async label=>{
 await select(label).click({button:'right'})
 await p.locator('#popup button').first().click()
 }
 const initial=await p.locator('#tree .tree-row>button:first-child').count()
 await remove('采样')
 assert.equal(await p.locator('#tree .tree-row>button:first-child').count(),initial-1)
 await p.reload()
 assert.equal(await p.locator('#tree .tree-row>button:first-child').count(),initial-1)
 await remove('嵌入式开发')
 assert.equal(await select('串口').count(),0)
 await p.click('#restore')
 await p.locator('#popup button').first().click()
 assert.equal(await p.locator('#tree .tree-row>button:first-child').count(),initial)
 if(name.endsWith('index.html')){
 await p.click('#folder')
 await remove(/^x$/)
 assert.equal(await select(/^C$/).count(),1)
 assert.equal(await select(/^A$/).count(),0)
 }
 while(await p.locator('#tree .tree-row>button:first-child').count())await remove(/./)
 await p.click('#newDoc')
 await p.keyboard.insertText('试写')
 assert(await p.locator('.tiptap').isVisible())
 assert(await p.isVisible('#summer'))
 await p.click('#settings')
 await p.click('input[name=snow]')
 await p.keyboard.press('Escape')
 assert(await p.isHidden('#summer'))
 await p.reload()
 assert(await p.isHidden('#summer'))
 await p.click('#settings')
 await p.click('input[name=snow]')
 await p.keyboard.press('Escape')
 assert(await p.isVisible('#summer'))
 assert.deepEqual(errors,[])
 console.log(name,'OK')
 await p.close()
 }
 }finally{await browser.close()}
})()
