require('./test-env.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {spawnSync}=require('node:child_process')
const root=path.resolve(__dirname)
const stage=path.resolve(root,process.argv[2]||'build/desktop')
if(!stage.startsWith(root+path.sep)||!fs.existsSync(path.join(stage,'resources/app/main.cjs')))throw Error('Invalid test stage')
const fixture=fs.mkdtempSync(path.join(root,'build/test-fixtures/.e2e-original-'))
if(!fixture.startsWith(root+path.sep))throw Error('Invalid fixture root')
const runtime=path.join(fixture,'runtime'),profile=path.join(fixture,'profile'),appDir=path.join(runtime,'resources/app')
fs.mkdirSync(appDir,{recursive:true});fs.mkdirSync(profile)
function linkTree(src,dst){
 const st=fs.lstatSync(src)
 if(st.isSymbolicLink())throw Error('unexpected link in runtime')
 if(st.isDirectory()){fs.mkdirSync(dst,{recursive:true});for(const n of fs.readdirSync(src))linkTree(path.join(src,n),path.join(dst,n))}
 else {try{fs.linkSync(src,dst)}catch{fs.copyFileSync(src,dst)}}
}
for(const name of fs.readdirSync(stage)){
 if(name==='resources')continue
 linkTree(path.join(stage,name),path.join(runtime,name))
}
for(const name of fs.readdirSync(path.join(stage,'resources'))){
 if(name==='app')continue
 linkTree(path.join(stage,'resources',name),path.join(runtime,'resources',name))
}
fs.writeFileSync(path.join(appDir,'package.json'),JSON.stringify({name:'moye-isolated-original-test',version:require('./package.json').version,main:'harness.cjs'}))
const original=path.join(fixture,'original.md')
fs.writeFileSync(original,'# Bound file\r\n\r\noriginal line\r\n')
const harness="const {app,dialog}=require('electron'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')\nconst fixture=process.env.MOYE_E2E,stage=process.env.MOYE_E2E_STAGE\napp.setPath('userData',path.join(fixture,'profile'))\nconst original=path.join(fixture,'original.md'),copy=path.join(fixture,'copy.md'),fresh=path.join(fixture,'fresh.md')\nconst protectedFile=path.join(fixture,'protected.md')\nfs.writeFileSync(protectedFile,'# Protected\\n\\n:::special\\n\\nmarker text\\n')\nlet saves=0,selected=original\ndialog.showOpenDialogSync=()=>[selected]\ndialog.showSaveDialogSync=()=>++saves===1?copy:fresh\napp.on('browser-window-created',(_,win)=>{\n win.hide()\n const web=win.webContents\n const run=fn=>web.executeJavaScript('('+fn.toString()+')()',true)\n const wait=ms=>new Promise(r=>setTimeout(r,ms))\n web.once('did-finish-load',async()=>{\n  try{\n   await wait(350)\n   assert.equal(await run(()=>document.getElementById('save').title),original)\n   assert.equal(web.session.isSpellCheckerEnabled(),false)\n   assert.deepEqual(await run(()=>[document.documentElement.spellcheck,document.querySelector('.tiptap').spellcheck,document.getElementById('source').spellcheck]),[false,false,false])\n   await run(()=>{\n    document.getElementById('raw').click()\n    const source=document.getElementById('source')\n    source.value=source.value.replace('original line','auto saved')\n    source.dispatchEvent(new Event('input'))\n   })\n   for(let i=0;i<40&&!fs.readFileSync(original,'utf8').includes('auto saved');i++)await wait(200)\n   assert.equal(fs.readFileSync(original,'utf8'),'# Bound file\\r\\n\\r\\nauto saved\\r\\n',await run(()=>[document.getElementById('source').value,document.getElementById('save').textContent]))\n   assert.equal(saves,0)\n   await run(()=>{\n    const source=document.getElementById('source')\n    source.value=source.value.replace('auto saved','explicit saved')\n    source.dispatchEvent(new Event('input'))\n    document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true}))\n   })\n   assert.equal(fs.readFileSync(original,'utf8'),'# Bound file\\r\\n\\r\\nexplicit saved\\r\\n')\n   assert.equal(saves,0)\n   fs.writeFileSync(original,'external change\\r\\n')\n   await run(()=>{\n    const source=document.getElementById('source')\n    source.value=source.value.replace('explicit saved','unsaved local')\n    source.dispatchEvent(new Event('input'))\n    document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true}))\n   })\n   assert.equal(fs.readFileSync(original,'utf8'),'external change\\r\\n')\n   assert.match(await run(()=>document.getElementById('save').textContent),/磁盘文件已改变/)\n   await run(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true,shiftKey:true})))\n   assert.equal(fs.readFileSync(original,'utf8'),'external change\\r\\n')\n   assert.match(fs.readFileSync(copy,'utf8'),/unsaved local/)\n   assert.equal(saves,1)\n   await run(()=>{\n    document.getElementById('newDoc').click()\n    document.getElementById('raw').click()\n    const source=document.getElementById('source')\n    source.value='# fresh content'\n    source.dispatchEvent(new Event('input'))\n    document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true}))\n   })\n   assert.equal(fs.readFileSync(fresh,'utf8'),'# fresh content')\n   assert.equal(saves,2)\n   assert.equal(await run(()=>document.getElementById('save').title),fresh)\n   assert.equal(await run(()=>document.getElementById('source').spellcheck),false)\n   selected=protectedFile\n   await run(()=>{\n    document.getElementById('openFile').click()\n    const pag=document.querySelector('.tiptap'),last=pag.querySelector('p:last-child')\n    pag.focus()\n    const sel=getSelection(),range=document.createRange()\n    range.selectNodeContents(last)\n    range.collapse(false);sel.removeAllRanges();sel.addRange(range)\n    if(!document.execCommand('insertText',false,' DIRECT'))throw Error('rich text insertion failed')\n   })\n   await wait(200)\n   assert.match(await run(()=>document.querySelector('.tiptap').innerText),/marker text DIRECT/)\n   assert.deepEqual(await run(()=>[document.querySelector('.tiptap').getAttribute('spellcheck'),document.querySelector('.tiptap').spellcheck]),['false',false])\n   await run(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'s',ctrlKey:true})))\n   assert.match(fs.readFileSync(protectedFile,'utf8'),/marker text DIRECT/)\n   assert.match(fs.readFileSync(protectedFile,'utf8'),/:::special/)\n   assert.equal(await run(()=>document.querySelectorAll('dialog[open]').length),0)\n   assert.equal(saves,2)\n   console.log('ELECTRON ORIGIN PASS: shell associated original, auto/explicit save, CRLF, external conflict, Save As, new file; visual/raw spellcheck disabled')\n   app.exit(0)\n  }catch(e){console.error(e.stack);app.exit(1)}\n })\n})\nrequire(path.join(stage,'resources/app/main.cjs'))\n"
fs.writeFileSync(path.join(appDir,'harness.cjs'),harness)
const exe=fs.readdirSync(runtime).find(n=>n.endsWith('.exe'))
if(!exe)throw Error('missing Electron test binary')
const proc=spawnSync(path.join(runtime,exe),[original],{cwd:fixture,env:{...process.env,MOYE_E2E:fixture,MOYE_E2E_STAGE:stage},windowsHide:true,timeout:30000,encoding:'utf8'})
console.log('Fixture:',fixture)
console.log(proc.stdout,proc.stderr)
if(proc.error)throw proc.error
assert.equal(proc.status,0)

