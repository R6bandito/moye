require('./test-env.cjs')

const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const stage=path.resolve(process.argv[2]||'build/desktop','resources/app')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1320,height:900}})
  p.setDefaultTimeout(6000)
  const errors=[],native=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('dialog',async d=>{native.push(d.message());await d.dismiss()})
  await p.addInitScript(({css})=>{
   window.calls=[]
   window.store={'C:\\\\fixtures\\\\original.md':'# Test\n\nhello world\n','C:\\\\fixtures\\\\protected.md':'# Protected\n\n:::special\n\nhello protected\n'}
   window.pick='C:\\\\fixtures\\\\original.md'
   window.receiveDocs=cb=>window.emitDocs=cb
   const doc=file=>({file,name:file.split('\\\\').pop().replace('.md',''),path:'fixtures',kind:'markdown',content:store[file]})
   window.disk=(op,...args)=>{
    calls.push([op,...args])
    switch(op){
     case 'pending':return {value:[]}
     case 'open':return {value:doc(pick)}
     case 'reload':return {value:doc(args[0])}
     case 'save':store[args[0]]=args[1];return {value:null}
     case 'draft':return {value:null}
     case 'history':return {value:[]}
     case 'mathStyle':return {value:css}
     case 'saveAs':return {value:null}
     default:return {value:null}
    }
   }
  },{css:fs.readFileSync(path.join(stage,'math.css'),'utf8')})
  await p.goto(pathToFileURL(path.join(stage,'index.html')).href)
  await p.waitForSelector('.tiptap')
  await p.click('#openFile')
  assert.equal(await p.locator('.tiptap').evaluate(el=>el.spellcheck),false)
  assert.equal(await p.locator('#source').evaluate(el=>el.spellcheck),false)
  await p.locator('.tiptap p').last().click()
  await p.keyboard.press('End')
  await p.keyboard.insertText(' A')
  await p.waitForTimeout(2300)
  assert.match(await p.evaluate(()=>store[pick]),/hello world A/)
  assert.equal(await p.evaluate(()=>calls.some(c=>c[0]==='saveAs')),false)
  assert.match(await p.locator('#save').innerText(),/原文件/)
  // Existing document retains the actual bound path, even via Ctrl+S.
  await p.keyboard.insertText(' B')
  await p.keyboard.press('Control+s')
  assert.match(await p.evaluate(()=>store[pick]),/hello world A B/)
  assert.equal(await p.evaluate(()=>calls.filter(c=>c[0]==='save').every(c=>c[1]===pick)),true)
  // Menu-triggered transient notification cannot swallow keyboard events.
  await p.click('#more')
  await p.locator('#popup button').filter({hasText:'打开历史版本'}).click()
  await p.waitForSelector('#editorNotice')
  await p.waitForTimeout(170)
  assert(await p.locator('.tiptap').evaluate(el=>el===document.activeElement))
  await p.keyboard.insertText(' C')
  assert.match(await p.locator('.tiptap').innerText(),/hello world A B C/)
  // Closing preferences must restore caret, not steal during the dialog.
  await p.click('#settings')
  await p.waitForSelector('#prefs[open]')
  await p.locator('#prefs select').first().focus()
  assert(await p.evaluate(()=>document.activeElement.closest('#prefs')!==null))
  await p.click('#prefClose')
  await p.waitForTimeout(170)
  assert(await p.locator('.tiptap').evaluate(el=>el===document.activeElement))
  await p.keyboard.insertText(' D')
  assert.match(await p.locator('.tiptap').innerText(),/hello world A B C D/)
  // Escape from an opened popup restores focus at the existing insertion point.
  await p.click('#more')
  await p.keyboard.press('Escape')
  await p.waitForTimeout(170)
  assert(await p.isHidden('#popup'))
  assert(await p.locator('.tiptap').evaluate(el=>el===document.activeElement))
  await p.keyboard.insertText(' E')
  assert.match(await p.locator('.tiptap').innerText(),/hello world A B C D E/)
  // Source mode continues to receive keyboard input after a modal closes.
  await p.click('#raw')
  await p.locator('#source').focus()
  await p.keyboard.press('Control+End')
  await p.click('#settings');await p.click('#prefClose');await p.waitForTimeout(170)
  assert(await p.locator('#source').evaluate(el=>el===document.activeElement))
  await p.keyboard.insertText('source tail')
  await p.keyboard.press('Control+s')
  assert.match(await p.evaluate(()=>store[pick]),/source tail/)
  await p.click('#raw')
  // Special-format files use the same direct path, without a modal.
  await p.evaluate(()=>pick='C:\\\\fixtures\\\\protected.md')
  await p.click('#openFile')
  assert.equal(await p.locator('.tiptap').evaluate(el=>el.spellcheck),false)
  assert.equal(await p.locator('#source').evaluate(el=>el.spellcheck),false)
  await p.locator('.tiptap p').last().click()
  await p.keyboard.press('End')
  await p.keyboard.insertText(' P')
  await p.keyboard.press('Control+s')
  assert.match(await p.evaluate(()=>store[pick]),/hello protected P/)
  assert.equal(await p.locator('dialog[open]').count(),0)
  assert(await p.locator('.tiptap').evaluate(el=>el===document.activeElement&&el.contains(getSelection().anchorNode)))
  await p.keyboard.insertText(' Q')
  await p.keyboard.press('Control+s')
  await p.waitForTimeout(170)
  assert.match(await p.evaluate(()=>store[pick]),/hello protected P Q/)
  assert.equal(await p.locator('dialog[open]').count(),0)
  assert.equal(await p.evaluate(()=>calls.filter(c=>c[0]==='save'&&c[1]===pick).length),2)
  await p.keyboard.insertText(' R')
  await p.waitForTimeout(2300)
  assert.match(await p.evaluate(()=>store[pick]),/hello protected P Q R/)
  assert.equal(await p.locator('dialog[open]').count(),0)
  assert(await p.locator('.tiptap').evaluate(el=>el===document.activeElement&&el.contains(getSelection().anchorNode)))
  assert.deepEqual(native,[]);assert.deepEqual(errors,[])
  console.log('renderer: original bound path, Ctrl+S, autosave, non-focusing notification, modal cancel, preferences, Escape, source caret, protected direct save/caret passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

