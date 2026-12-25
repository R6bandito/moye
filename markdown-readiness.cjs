const {chromium}=require('playwright')
const assert=require('assert/strict')
const fs=require('fs')
const code=String.fromCharCode(96).repeat(3)
const snippets={
 frontmatter:'---\ntitle: 设备参考\nversion: 2\n---',
 list:'- [ ] 读入\n- [x] 发送',
 table:'| 地址 | 说明 |\n| :-- | --: |\n| 0xA1 | 写入 |',
 code:code+'cpp\nint a = 1;\n// **采样**\n'+code,
 formula:'$$\nx = '+String.fromCharCode(92)+'frac{1}{2}\n$$',
 tip:'> [!TIP]\n> 注意顺序',
 image:'![示波器图](images/curve.png)',
 footnote:'这里有脚注[^1]。\n\n[^1]: 来自芯片手册',
 html:'<details><summary>详情</summary>寄存器</details>',
 link:'请看 [协议][v1]。\n\n[v1]: https://example.org/book',
 mermaid:code+'mermaid\nflowchart LR\n  A-->B\n'+code,
 common:'## 通信\n\n先读 **参数**，再按 _示例_ 操作。\n\n1. 打开\n2. 校对'
}
;(async()=>{
 const b=await chromium.launch({channel:'msedge'})
 try{
 const p=await b.newPage()
 p.setDefaultTimeout(2200)
 p.on('pageerror',e=>console.log('error',e.message.slice(0,95)))
 p.on('dialog',d=>d.dismiss())
 await p.goto(require('url').pathToFileURL(require('path').resolve('墨页-技术写作初版.html')).href)
 for(const [key,block] of Object.entries(snippets)){
 const sample=(key==='frontmatter'?block+'\n\n':'')+'# 实测 '+key+'\n\n前言内容。\n\n'+(key==='frontmatter'?'':block+'\n\n')+'末尾段落。\n'
 await p.setInputFiles('#file',{name:key+'.md',mimeType:'text/markdown',buffer:Buffer.from(sample)})
 await p.waitForSelector('.tiptap p')
 await p.waitForFunction(()=>document.querySelector('.tiptap')?.innerText.includes('末尾段落'))
 const view=await p.locator('.tiptap').innerText();const boxes=await p.locator('.tiptap input[type=checkbox]').count()
 for(const word of ['末尾段落','前言内容']){
  await p.locator('.tiptap p').filter({hasText:word}).first().click()
  await p.keyboard.press('End')
  await p.keyboard.insertText('新增')
  await p.click('#raw')
  const out=await p.inputValue('#source')
  assert(out.includes(block),key+' changed')
  if(word==='前言内容'){
   const [download]=await Promise.all([p.waitForEvent('download'),p.keyboard.press('Control+s')])
   assert.equal(fs.readFileSync(await download.path(),'utf8'),out)
  }
  if(!out.includes(block)&&word==='末尾段落')console.log('md',JSON.stringify(out).slice(0,188));console.log(key,word,out.includes(block)?'intact':'CHANGED',key==='frontmatter'?view.includes('title:'):key==='list'?boxes:key==='html'?view.includes('寄存器'):'')
  await p.click('#raw')
 }
 const tail=p.locator('.tiptap p').filter({hasText:'末尾段落'}).last()
 await tail.click()
 await p.keyboard.press('End')
 await p.keyboard.press('Enter')
 await p.keyboard.insertText('新建段落')
 const [dl]=await Promise.all([p.waitForEvent('download'),p.keyboard.press('Control+s')])
 const data=fs.readFileSync(await dl.path(),'utf8')
 assert(data.includes(block)&&data.includes('新建段落'),key+' insert changed another block')
 if(key==='mermaid')console.log('mermaid',await p.locator('pre code').count(),'code blocks')
 if(key==='list'){
  const checks=p.locator('li[data-checked] input')
  assert.equal(await checks.count(),2)
  assert(await checks.last().isChecked())
  await checks.first().click()
  await p.click('#raw')
  const raw=await p.inputValue('#source')
  console.log('list after check:',raw.split('\n').filter(t=>t.includes('[')).join(' '))
  assert(raw.includes('[x] 读入')&&raw.includes('[x] 发送'))
  await p.click('#raw')
  assert(await checks.first().isChecked())
 }
 }
 }finally{await b.close()}
})()
