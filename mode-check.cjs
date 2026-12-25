require('./test-env.cjs')
const fs=require('fs')
const test=fs.readFileSync('verify-main.cjs','utf8')
const runner=test.slice(0,test.indexOf(' await web.capturePage'))+`
 fs.writeFileSync(file,'---\\ntitle: sample\\n---\\n\\n# Markdown\\n\\n[TOC]\\n\\ntext')
 console.log(await run(()=>{
 const click=id=>document.getElementById(id).click()
 const check=()=>document.querySelector('#source').hidden&&!document.querySelector('#page').hidden&&!!document.querySelector('.tiptap[contenteditable=true]')
 click('raw')
 click('newDoc')
 const fresh=check()
 click('openFile')
 const open=check()
 click('raw')
 const raw=document.querySelector('#source').value.startsWith('---')
 click('newDoc')
 click('openFile')
 return {fresh,open,raw,reopen:check()}
 }))
 console.log('unchanged',fs.readFileSync(file,'utf8').startsWith('---'))
`+test.slice(test.indexOf(' }catch(e){console.log(e.message)'))
const trial=fs.readFileSync('trial.cjs','utf8').replace('verify-main.cjs','build/test-output/check-mode.tmp')
fs.writeFileSync('build/test-output/check-mode.tmp',runner)
try{new Function('require','process',trial)(require,process)}finally{fs.unlinkSync('build/test-output/check-mode.tmp')}
