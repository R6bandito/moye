const {app,BrowserWindow,dialog,ipcMain,Menu}=require('electron')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {randomUUID,createHash}=require('node:crypto')
const known=new Map()

const filter=[{name:'Markdown',extensions:['md','markdown','txt']}]
let win
const watchers=new Map()
let watchTimer
function signalChanges(){
 clearTimeout(watchTimer)
 watchTimer=setTimeout(()=>{if(win&&!win.isDestroyed())win.webContents.send('file-changes')},180)
}
function watchFiles(files){
 const dirs=new Set(files.filter(file=>known.has(file)).map(file=>path.dirname(file)))
 for(const [dir,w] of watchers)if(!dirs.has(dir)){w.close();watchers.delete(dir)}
 for(const dir of dirs)if(!watchers.has(dir)){
  try{
   const w=fs.watch(dir,(_event,name)=>{
    if(!name||[...known.keys()].some(file=>path.dirname(file)===dir&&path.basename(file).toLowerCase()===String(name).toLowerCase()))signalChanges()
   })
   w.on('error',()=>{w.close();watchers.delete(dir);signalChanges()})
   watchers.set(dir,w)
  }catch{}
 }
}
function checkFile(file,accept){
 if(!known.has(file))return {state:'missing'}
 let raw
 try{raw=fs.readFileSync(file,'utf8')}catch(e){return {state:e.code==='ENOENT'?'missing':'unavailable'}}
 if(raw.includes('\uFFFD'))return {state:'unavailable'}
 if(raw===known.get(file))return {state:'same'}
 if(accept)known.set(file,raw)
 return {state:'changed',content:accept?raw:undefined}
}
function describe(file,refreshing=false){
 file=fs.realpathSync.native(path.resolve(file))
 const raw=fs.readFileSync(file,'utf8')
 if(raw.includes('\uFFFD'))throw Error('请先将文件转换为 UTF-8')
 if(!known.has(file)||refreshing)known.set(file,raw)
 return {file,name:path.parse(file).name,path:path.basename(path.dirname(file)),content:raw,kind:'markdown',base:pathToFileURL(path.dirname(file)+path.sep).href}
}
function versions(file){
 return path.join(app.getPath('userData'),'versions',createHash('sha256').update(file).digest('hex'))
}
function recoveryPath(file){
 return path.join(app.getPath('userData'),'recovery',path.basename(versions(file))+'.json')
}
function atomicWrite(file,raw,verify){
 const tmp=file+'.'+randomUUID()+'.tmp'
 try{
  fs.writeFileSync(tmp,raw,{flag:'wx',flush:true})
  verify?.()
  fs.renameSync(tmp,file)
 }finally{
  try{fs.unlinkSync(tmp)}catch(e){if(e.code!=='ENOENT')console.warn(e.message)}
 }
}
function write(file,raw){
 if(!known.has(file))throw Error('请先打开文档')
 const old=known.get(file)
 const journal=recoveryPath(file)
 fs.mkdirSync(path.dirname(journal),{recursive:true})
 atomicWrite(journal,JSON.stringify({file,raw,...(typeof old==='string'?{originalHash:originalHash(old)}:{})}))
 const verify=()=>{
  if((fs.existsSync(file)?fs.readFileSync(file,'utf8'):null)!==old)throw Error('磁盘文件已改变，请另存为')
 }
 verify()
 if(old!==raw){
 if(old!==null){
  const dir=versions(file)
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(path.join(dir,Date.now()+'.md'),old,{flag:'wx',flush:true})
  for(const name of fs.readdirSync(dir).filter(n=>/^\d+\.md$/.test(n)).sort().slice(0,-60))fs.unlinkSync(path.join(dir,name))
 }
 atomicWrite(file,raw,verify)
 known.set(file,raw)
 }
 try{fs.unlinkSync(journal)}catch(e){console.warn(e.message)}
}
function originalHash(raw){
 return createHash('sha256').update(raw).digest('hex')
}
function keepDraft(file,raw){
 const original=known.get(file)
 if(typeof original!=='string'||typeof raw!=='string')throw Error('请先打开文档')
 const dest=recoveryPath(file)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 atomicWrite(dest,JSON.stringify({file,raw,originalHash:originalHash(original)}))
}
function clearDraft(file){
 if(!known.has(file))throw Error('请先打开文档')
 try{fs.unlinkSync(recoveryPath(file))}catch(e){if(e.code!=='ENOENT')throw e}
}
const actions={
 watchFiles,checkFile,
 draft:keepDraft,
 discardDraft(file){
  if(!known.has(file))throw Error('请先打开文档')
  const doc=describe(file,true)
  clearDraft(file)
  return doc
 },
 draftBatch(edits){
  const previous=new Map()
  for(const {file,after} of edits){
   if(!known.has(file)||typeof after!=='string')throw Error('恢复稿清单无效')
   const dest=recoveryPath(file)
   previous.set(dest,fs.existsSync(dest)?fs.readFileSync(dest,'utf8'):null)
  }
  try{
   for(const {file,after} of edits)keepDraft(file,after)
  }catch(e){
   for(const [target,raw] of previous){
    if(raw===null)fs.rmSync(target,{force:true})
    else atomicWrite(target,raw)
   }
   throw e
  }
 },
 replaceFiles(edits){
  const changes=new Map()
  function verify(file,original){
   if(!known.has(file)||known.get(file)!==original||fs.readFileSync(file,'utf8')!==original)
    throw Error(path.basename(file)+' 已变化，请重新打开文件后再预览')
  }
  for(const {file,before,after} of edits){
   verify(file,before)
   if(changes.has(file)||typeof after!=='string')throw Error('替换清单无效')
   changes.set(file,{before,after})
  }
  const written=[]
  try{
   for(const [file,{after}] of changes){
    write(file,after)
    written.push(file)
   }
  }catch(error){
   const failed=[]
   for(const file of written.reverse()){
    const {before,after}=changes.get(file)
    try{
     atomicWrite(file,before,()=>verify(file,after))
     known.set(file,before)
    }catch{failed.push(file)}
   }
   if(failed.length)throw Error('这些文件未能回退，请检查历史版本：'+failed.join('、'))
   throw error
  }
 },
 mathStyle(){return fs.readFileSync(path.join(__dirname,'math.css'),'utf8')},
 asset(file,relative){
  if(file&&!known.has(file))throw Error('请先打开文档')
  const dir=fs.realpathSync(file?path.dirname(file):__dirname)
  const target=fs.realpathSync(path.resolve(dir,decodeURIComponent(relative)))
  const rel=path.relative(dir,target)
  const type={'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.gif':'gif','.bmp':'bmp','.webp':'webp','.svg':'svg+xml','.avif':'avif'}[path.extname(target).toLowerCase()]
  if(!type||rel.startsWith('..')||path.isAbsolute(rel)||(!file&&rel!=='chart.png'))throw Error('请将图片放在文档目录内')
  return 'data:image/'+type+';base64,'+fs.readFileSync(target).toString('base64')
 },
 pending(){
  const dir=path.dirname(recoveryPath(''))
  if(!fs.existsSync(dir))return []
  const drafts=[]
  for(const name of fs.readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.json$/.test(n))){
   try{
    const {file,raw,originalHash:hash}=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'))
    if(hash&&path.basename(recoveryPath(file))===name&&fs.existsSync(file)){
     const original=fs.readFileSync(file,'utf8')
     if(originalHash(original)===hash){
      known.set(file,original)
      drafts.push({...describe(file),content:raw,awaiting:true,path:'恢复稿'})
      continue
     }
    }
    drafts.push({name:path.parse(file).name+' 恢复稿',path:'恢复稿',kind:'markdown',content:raw,base:pathToFileURL(path.dirname(file)+path.sep).href})
   }catch(e){console.warn(e.message)}
  }
  return drafts
 },
 reload(file){
  if(!known.has(file))throw Error('请先打开文档')
  return describe(file,true)
 },
 open(){
  const file=dialog.showOpenDialogSync(win,{filters:filter})?.[0]
  return file&&describe(file)
 },
 folder(){
  const root=dialog.showOpenDialogSync(win,{properties:['openDirectory']})?.[0]
  if(!root)return []
  const list=[]
  function visit(dir){
   for(const item of fs.readdirSync(dir,{withFileTypes:true})){
    const file=path.join(dir,item.name)
    if(item.isDirectory()&&!item.name.startsWith('.')&&item.name!=='node_modules')visit(file)
    if(item.isFile()&&/\.(md|markdown)$/i.test(item.name)){
     const doc=describe(file)
     doc.root=root
     doc.path=path.relative(path.dirname(root),dir).split(path.sep).join('/')
     list.push(doc)
    }
   }
  }
  visit(root)
  return list
 },
 save:write,
 saveAs(name,raw,previous){
  const selected=dialog.showSaveDialogSync(win,{defaultPath:previous||name+'.md',filters:filter})
  if(!selected)return
  // Canonicalize existing paths so case variants/symlinks cannot accidentally
  // create a duplicate document or replace an already-open original.
  const file=fs.existsSync(selected)?fs.realpathSync.native(path.resolve(selected)):path.resolve(selected)
  if(known.has(file))throw Error('请选择一个新的文件名')
  known.set(file,fs.existsSync(file)?fs.readFileSync(file,'utf8'):null)
  const root=known.has(previous)?path.dirname(previous):__dirname
  if(root!==path.dirname(file)){
   const assets=new Map()
   raw=raw.replace(/(!\[[^\]]*\]\()((?:images\/[^)\s]+|chart\.png))(?=[) ])/g,(match,start,rel)=>{
    if(!/^(images\/[\w.-]+\.(?:png|jpe?g|gif|webp|bmp)|chart\.png)$/i.test(rel))return match
    if(!assets.has(rel)){
     const asset=path.join(root,rel)
     if(!fs.existsSync(asset))return match
     assets.set(rel,actions.image(file,fs.readFileSync(asset),path.extname(rel).slice(1).toLowerCase()))
    }
    return start+assets.get(rel)
   })
  }

  write(file,raw)
  if(previous&&known.has(previous))clearDraft(previous)
  return describe(file)
 },
 image(file,bytes,ext){
  if(!known.has(file)||!['png','jpg','gif','webp','jpeg','bmp'].includes(ext))throw Error('请选择 PNG、JPEG、GIF、BMP 或 WebP')
  const rel='images/'+randomUUID()+'.'+ext
  fs.mkdirSync(path.dirname(path.join(path.dirname(file),rel)),{recursive:true})
  fs.writeFileSync(path.join(path.dirname(file),rel),Buffer.from(bytes),{flag:'wx',flush:true})
  return rel
 },
 history(file){
  if(!known.has(file))return
  const dir=versions(file)
  if(!fs.existsSync(dir))return []
  return fs.readdirSync(dir).filter(n=>/^\d+\.md$/.test(n)).sort().reverse().map(n=>({time:Number(n.split('.')[0]),raw:fs.readFileSync(path.join(dir,n),'utf8')}))
 },
 native(){Menu.buildFromTemplate(['undo','redo','cut','copy','paste','selectAll'].map(role=>({role}))).popup({window:win})}
}
function fromShell(argv,cwd){
 const docs=[]
 for(const arg of argv.slice(1)){
  if(arg.startsWith('-')||!/.+\.(md|markdown|txt)$/i.test(arg))continue
  const file=path.resolve(cwd,arg)
  try{
   if(fs.statSync(file).isFile())docs.push(describe(file))
  }catch(e){dialog.showErrorBox('无法打开文档',path.basename(file)+' · '+e.message)}
 }
 return docs
}
app.whenReady().then(()=>{
 if(!app.requestSingleInstanceLock()){app.quit();return}
 app.on('second-instance',(_e,args,cwd)=>{
  if(!win||win.isDestroyed())return
  if(win.isMinimized())win.restore()
  win.show()
  win.focus()
  const files=fromShell(args,cwd)
  if(files.length)win.webContents.send('open-documents',files)
 })
 app.setAppUserModelId('cn.moye.markdown')

 Menu.setApplicationMenu(null)
 win=new BrowserWindow({backgroundColor:'#ffffff',icon:path.join(__dirname,'moye.ico'),width:1320,height:900,minWidth:760,minHeight:540,webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,spellcheck:false}})
 win.webContents.session.setSpellCheckerEnabled(false)
 win.on('closed',()=>{clearTimeout(watchTimer);for(const w of watchers.values())w.close();watchers.clear()})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 ipcMain.on('files',(event,op,...args)=>{
  try{
   if(event.sender!==win.webContents||!Object.hasOwn(actions,op))throw Error('未知操作')
   event.returnValue={value:actions[op](...args)}
  }catch(err){event.returnValue={error:err.message}}
 })
 win.webContents.once('did-finish-load',()=>{
  win.webContents.send('open-documents',fromShell(process.argv,process.cwd()))
 })
 win.loadFile(path.join(__dirname,'index.html'))
})
app.on('window-all-closed',()=>app.quit())
