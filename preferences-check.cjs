require('./test-env.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const file of ['build/desktop/resources/app/index.html','build/offline.html']){
 const desktop=file.includes('resources')
 const p=await browser.newPage({viewport:{width:1320,height:900}})
 p.setDefaultTimeout(3000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('dialog',d=>d.accept())
 if(desktop)await p.addInitScript(()=>{
 window.calls=[]
 const base={file:'sample.md',name:'sample',path:'test',kind:'markdown',content:'# original'}
 window.disk=(op,...args)=>{
  const log=JSON.parse(localStorage.getItem('trial-log')||'{}')
  calls.push(op)
  if(op==='pending')return {value:log.text?[{...base,content:log.text,awaiting:true,path:'恢复稿'}]:[]}
  if(op==='open')return {value:{...base,content:log.file||base.content}}
  if(op==='save'){log.file=args[1];delete log.text}
  if(op==='draft')log.text=args[1]
  if(op==='discardDraft')delete log.text
  localStorage.setItem('trial-log',JSON.stringify(log))
  return {value:op==='discardDraft'?{...base,content:log.file||base.content}:null}
 }
 })
 await p.goto(pathToFileURL(path.resolve(file)).href)
 const field=name=>p.locator('#prefs [name='+name+']')
 await p.click('#settings')
 await p.click('#savingPrefs')
 assert.equal(await field('delay').inputValue(),'2000')
 await field('delay').selectOption('5000')
 await field('interval').selectOption('30000')
 if(desktop){
  await field('auto').click()
  assert(await field('delay').isDisabled())
  await p.screenshot({path:'build/test-output/保存设置预览.png'})
 }
 await p.click('#writingPrefs')
 await field('theme').selectOption('night')
 await field('indent').selectOption('2')
 await field('numbers').click()
 await field('density').selectOption('1.6')
 await p.click('#prefClose')
 assert(await p.locator('#page').evaluate(n=>n.classList.contains('hide-numbers')))
 await p.reload()
 assert(await p.locator('html').evaluate(n=>n.classList.contains('night')))
 await p.click('#settings')
 assert.equal(await field('indent').inputValue(),'2')
 assert.equal(await field('density').inputValue(),'1.6')
 await p.click('#savingPrefs')
 assert.equal(await field('delay').inputValue(),'5000')
 assert.equal(await field('interval').inputValue(),'30000')
 await p.click('#prefClose')
 await p.locator('.tiptap pre code').first().click()
 await p.keyboard.press('Home')
 await p.keyboard.press('Tab')
 console.log('tab',await p.locator('.tiptap pre code').first().textContent().then(t=>t.slice(0,6)))
 if(desktop){
  await p.click('#openFile')
  await p.click('#raw')
  await p.fill('#source','# off token')
  await p.waitForTimeout(820)
  console.log('off',await p.innerText('#save'))
  assert.equal(await p.evaluate(()=>calls.filter(c=>c==='draft').length),1)
  await p.click('#newDoc')
  await p.click('#tabs .tab >> text=sample')
  await p.click('#tabs .selected button')
  await p.click('#draftClose .keep')
  assert.equal(await p.evaluate(()=>calls.includes('save')),false)
  await p.reload()
  assert((await p.innerText('.tiptap')).includes('off token'))
  await p.keyboard.press('Control+s')
  assert.equal(await p.evaluate(()=>calls.filter(c=>c==='save').length),1)
  await p.locator('.tiptap').click()
  await p.keyboard.insertText('改稿')
  await p.locator('#tabs .selected button').click()
  await p.click('#draftClose .drop')
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('trial-log')).file),'# off token')
  await p.reload()
  assert(!(await p.evaluate(()=>JSON.parse(localStorage.getItem('trial-log')).text)))
 }
 console.log(file,errors)
 assert.deepEqual(errors,[])
 await p.close()
 }
 }finally{await browser.close()}
})()
