require('./test-env.cjs')
const {chromium}=require('playwright')
const fs=require('fs')
;(async()=>{
const b=await chromium.launch({channel:'msedge'})
try{
const p=await b.newPage()
p.on('pageerror',e=>console.log('error',e.message))
p.setDefaultTimeout(3500)
await p.goto(require('url').pathToFileURL(require('path').resolve('build/desktop/resources/app/index.html')).href)
const body=require('./lesson.js').lesson
const md=body+'\n\n## 脚注部分\n\n另一个段落。\n'
await p.setInputFiles('#file',{name:'样本.md',mimeType:'text/markdown',buffer:Buffer.from(md)})
await p.click('#outlineTab')
await p.locator('#outline button').last().click()
console.log('headings',await p.locator('#outline button').count(),await p.locator('#outline [aria-current]').innerText())
await p.locator('.tiptap p').filter({hasText:'另一个段落'}).click()
await p.keyboard.press('End')
await p.keyboard.insertText('只改这里')
await p.click('#raw')
const raw=await p.inputValue('#source')
fs.writeFileSync('build/test-output/case-a.tmp',md);fs.writeFileSync('build/test-output/case-b.tmp',raw)
console.log('raw headings',await p.locator('#outline button').count())
await p.locator('#outline button').nth(1).click()
console.log('raw select',await p.evaluate(()=>document.querySelector('#source').selectionStart))
}finally{await b.close()}
})()
