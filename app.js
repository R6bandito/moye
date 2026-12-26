import {diagramEditor} from './diagrams.js'
import {metadata} from './metadata.js'
import {setupSidebar} from './sidebar.js'
import { seasons } from './seasons.js'
import { Editor } from '@tiptap/core'
import { TechnicalCode as CodeBlockLowlight } from './technical.js'
import cpp from 'highlight.js/lib/languages/cpp'
import rust from 'highlight.js/lib/languages/rust'
import typescript from 'highlight.js/lib/languages/typescript'
import sql from 'highlight.js/lib/languages/sql'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import java from 'highlight.js/lib/languages/java'
import yaml from 'highlight.js/lib/languages/yaml'
import plaintext from 'highlight.js/lib/languages/plaintext'
import { createLowlight } from 'lowlight'
import c from 'highlight.js/lib/languages/c'
import go from 'highlight.js/lib/languages/go'
import bash from 'highlight.js/lib/languages/bash'
import js from 'highlight.js/lib/languages/javascript'
import python from 'highlight.js/lib/languages/python'
import json from 'highlight.js/lib/languages/json'
const lowlight=createLowlight({c,go,bash,javascript:js,python,json,cpp,rust,typescript,sql,xml,css,java,yaml,plaintext})
import StarterKit from '@tiptap/starter-kit'
import {TaskItem,TaskList} from '@tiptap/extension-list'
import {extensions,formula,labels} from './writing.js'
import {TechnicalMarkdown as Markdown,Numbers,TargetTag,TechRef,referencePicker} from './numbering.js'
import { Leaf,CalendarDays,Snowflake,Moon,Sun } from 'lucide'
import { createIcons, Feather, PanelLeft, SquarePen, Search, FolderOpen, Plus, Settings, BookOpen, Maximize, Minimize, Ellipsis, FileText, X, ChevronDown, ChevronRight, Folder, CheckCheck, Images, Bold, Italic, Strikethrough, Heading2, Quote, List, Undo2, Redo2, Download, Pencil, Trash2, ImagePlus, Minus, Type, Check, Link, Code, Underline } from 'lucide'
const icons={Leaf,CalendarDays,Snowflake,Moon,Sun,Feather,PanelLeft,SquarePen,Search,FolderOpen,Plus,Settings,BookOpen,Maximize,Minimize,Ellipsis,FileText,X,ChevronDown,ChevronRight,Folder,CheckCheck,Images,Bold,Italic,Strikethrough,Heading2,Quote,List,Undo2,Redo2,Download,Pencil,Trash2,ImagePlus,Minus,Type,Check,Link,Code,Underline}
const paint=()=>createIcons({icons})
const $=id=>document.getElementById(id)
const icon=name=>'<i data-lucide="'+name+'"></i>'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
import {lesson} from './lesson.js'
const guide=`<h1>串口通信与数据帧解析</h1>
<p>串口收到的是连续的字节流。一次读取可能只拿到半帧，也可能同时读到几帧。接收端怎么知道一条消息从哪里开始，又在哪里结束？</p>
<h2>数据帧格式</h2>
<p>假设设备用 <code>0xAA 0x55</code> 标记帧头，紧接着的一个字节表示载荷长度。下面这帧携带了三个字节的数据，最后一个字节是载荷的异或校验值。</p>
<pre><code class="language-c">// 帧头        长度     数据              校验
   0xAA, 0x55,  0x03,    0x10, 0x20, 0x40,  0x70</code></pre>
<p>长度字段只统计载荷。算上帧头、长度和校验，这一帧共占 <strong>7 个字节</strong>。</p>
<h2>处理不完整的数据帧</h2>
<p>找到帧头后，先检查缓冲区里是否已有长度字段。读出长度后再判断剩余数据够不够，缺少的部分留到下一次接收时补齐。</p>
<pre><code class="language-c">bool frame_ready(const uint8_t *buf, size_t size) {
    if (size &lt; 3) return false;
    if (buf[0] != 0xAA || buf[1] != 0x55) return false;

    const size_t frame_size = buf[2] + 4;
    return size &gt;= frame_size;
}</code></pre>
<blockquote><p>这里的 <code>frame_ready</code> 只判断帧头和长度。交给上层处理前，还需要验证校验字节。</p></blockquote>
<h2>验证拆包行为</h2>
<p>把示例帧分两次送入缓冲区，第一次只写入前五个字节。此时解析器应保留已有数据，等最后两个字节到达后再输出一帧。</p>`
const seed=[
 ['串口通信与数据帧解析','嵌入式开发',guide],
 ['环形缓冲区','嵌入式开发','读指针指向下一个待读取的位置，写指针指向下一个可写入的位置。'],
 ['设备调试记录','嵌入式开发','复现条件：设备连续发送两帧，主机一次读出了全部字节。'],
 ['接口设计','Go 工程笔记','<h1>接口设计</h1><p>让调用方定义自己需要的行为。比如记录日志只需要写入字节，就可以接收一个 <code>io.Writer</code>。</p><pre><code class="language-go">func logLine(w io.Writer, line string) error {\n    _, err := fmt.Fprintln(w, line)\n    return err\n}</code></pre>'],
 ['并发与超时','Go 工程笔记','调用方可以通过 context 传递截止时间。'],
 ['性能分析','Go 工程笔记','用同一组输入对照两次采样。'],
 ['命令速查','','<h1>命令速查</h1><h2>运行测试</h2><pre><code class="language-bash">go test ./...</code></pre>']
]
import {loadPreferences,setupPreferences} from './preferences.js'
const desktop=!!window.disk
const key=desktop?'moye-desktop-v1':'moye-offline-v1'
let docs=seed.map(([name,path,body])=>({name,path,content:body.startsWith('<')?body:'<h1>'+name+'</h1><p>'+body+'</p>'}))
docs.unshift({name:'采样与信号重建',path:'嵌入式开发',kind:'markdown',content:lesson})
if(typeof window.receiveDocs==='function')docs=docs.slice(0,1)
let current=0,tabs=docs.length>1?[0,1]:[0],folded=new Set(),editor,dirty=false

try{const saved=JSON.parse(localStorage.getItem(key));if(saved)({docs,current,tabs}=saved)}catch{}
for(const doc of docs)delete doc.source
if(desktop){
 const pending=disk('pending')
 if(pending.length){
  current=docs.length
  docs.push(...pending)
  tabs=[current]
 }
}
const prefs=loadPreferences(localStorage.getItem(key)!==null||docs.some(d=>d.awaiting))
const scroll=$('scroll'),popup=$('popup')
setupSidebar()
const toggle=()=>document.body.classList.toggle('closed')
if(innerWidth<=800)toggle()
function stash(){
 const drafts=docs.filter(d=>!d.file)
 const active=Math.max(0,drafts.indexOf(docs[current]))
 if(drafts.length)localStorage.setItem(key,JSON.stringify({docs:drafts,current:active,tabs:[active]},(k,v)=>k==='source'?undefined:v))
 else localStorage.removeItem(key)
}
import { preserve } from './preserve.js'
import {splitHeader} from './metadata.js'
import {installFocusRecovery,notify} from './focus-restore.js'
import {editingMenu,formatItems,editLink,copyText} from './editing-menu.js'
import {navigationMotion,setupMathTools,setupMediaTone} from './appearance.js'
import { ArticleVideo } from './video.js'
setupMediaTone($('page'))
const hideMathTools=setupMathTools($('page'),()=>editor)
const front=metadata(change)
let baseline,opening
const externalEnabled=typeof window.receiveFileChanges==='function'
function externalStatus(d){
 return d.external==='missing'?'原文件已移动或删除；Ctrl Shift S 另存':d.external==='unavailable'?'暂时无法读取原文件；Ctrl Shift S 另存':'磁盘文件已改变，本地修改已保留；Ctrl Shift S 另存，或关闭标签并放弃修改后重新打开'
}
function scanFile(id,rebuild=false){
 const d=docs[id]
 if(!externalEnabled||!d?.file||d.removed)return
 const local=d.awaiting||d.unsaved||(id===current&&dirty)
 let result
 try{result=disk('checkFile',d.file,!local)}catch{return}
 if(result.state==='same'){
  if(d.external){delete d.external;if(id===current)$('save').textContent=saveStatus(d)}
  return
 }
 if(result.state!=='changed'||local){
  d.external=result.state
  if(id===current){
   if(dirty){try{const raw=markdown();disk('draft',d.file,raw);d.content=raw;d.awaiting=true;dirty=false}catch{}}
   $('save').textContent=externalStatus(d)
  }
  markTabs()
  return
 }
 delete d.external
 d.content=result.content
 d.kind='markdown'
 if(id===current&&rebuild&&editor){
  const focus=editor.view.dom.contains(document.activeElement)||document.activeElement===source
  const selection=d.source?[source.selectionStart,source.selectionEnd]:[editor.state.selection.from,editor.state.selection.to]
  const top=scroll.scrollTop, sourceTop=source.scrollTop
  switchDoc(id,{refresh:true,focus,selection,top,sourceTop})
  $('save').textContent='原文件已从磁盘刷新'
 }
}
function watchWorkspace(){
 if(externalEnabled)try{disk('watchFiles',docs.filter(d=>!d.removed&&d.file).map(d=>d.file))}catch{}
}
function scanWorkspace(){for(let id=0;id<docs.length;id++)scanFile(id,true)}

function saveStatus(d){
 if(d.external)return externalStatus(d)
 return d.awaiting?'恢复稿已暂存 · Ctrl S 写回原文件':d.file?'已保存至原文件':desktop?'新文档已暂存 · Ctrl S 选择文件':'浏览器副本已暂存 · Ctrl S 下载文件'
}
function save(explicit=false){
 clearTimeout(timer)
 clearTimeout(deadline)
 deadline=null
 const d=docs[current]
 if(!d)return true
 if(d.external&&d.file){
  if(dirty){try{const raw=markdown();disk('draft',d.file,raw);d.content=raw;d.awaiting=true;dirty=false}catch(e){$('save').textContent=e.message;return false}}
  $('save').textContent=externalStatus(d);markTabs();return !explicit
 }
 if(!dirty&&!(explicit&&d.awaiting)){
  $('save').textContent=d.awaiting?saveStatus(d):d.file?'正在编辑原文件':'本地草稿 · 尚无文件路径'
  return true
 }
 try{
  const raw=dirty?markdown():d.content
  if(!d.file&&!prefs.auto&&!d.unsaved){
   d.savedDraft={content:d.content,kind:d.kind}
   d.unsaved=true
  }
  d.content=raw
  d.kind='markdown'
  if(!d.file)stash()
  // Auto-write is controlled only by the user's preference. Explicit Ctrl+S
  // always writes the bound original through the same conflict-checked path.
  if(d.file&&!explicit&&!prefs.auto){
   disk('draft',d.file,raw)
   d.awaiting=true
   dirty=false
   $('save').textContent=saveStatus(d)
   markTabs()
   return true
  }else if(d.file){
   disk('save',d.file,raw)
   delete d.awaiting
   delete d.keepOriginal
   d.unmapped=false
   if(source.hidden){
    opening=splitHeader(raw).body
    baseline=editor.getMarkdown()
   }
  }
  dirty=false
  $('save').textContent=saveStatus(d)
  markTabs()
  return true
 }catch(e){
  if(externalEnabled&&d.file){scanFile(current);if(d.external)return !dirty&&!explicit}
  $('save').textContent=e.message+' · Ctrl Shift S 另存'
  return false
 }
}

function stats(){
 $('words').textContent=(source.hidden?editor.getText():source.value).replace(/\s/g,'').length.toLocaleString()+' 字'
 $('pictures').innerHTML=icon('images')+(source.hidden?editor.view.dom.querySelectorAll('figure img').length:0)+' 张图片'
 paint()
}
let timer,deadline
function codeIndent(view,event,count){
 if(event.key!=='Tab'||event.ctrlKey||event.altKey||event.metaKey||!view.editable)return false
 const {selection,tr}=view.state
 const start=selection.$from,end=selection.$to
 if(start.parent.type.name!=='codeBlock'||!start.sameParent(end))return false
 const spaces=' '.repeat(count)
 if(selection.empty&&!event.shiftKey)view.dispatch(tr.insertText(spaces))
 else{
  const base=start.start()
  const body=start.parent.textContent
  let pos=start.parentOffset?body.lastIndexOf('\n',start.parentOffset-1)+1:0
  while(pos<=end.parentOffset){
   if(event.shiftKey){
    const size=body.slice(pos,pos+count).match(/^ +|^\t/)?.[0].length||0
    if(size)tr.delete(tr.mapping.map(base+pos),tr.mapping.map(base+pos+size))
   }else tr.insertText(spaces,tr.mapping.map(base+pos))
   const nl=body.indexOf('\n',pos)
   if(nl<0||nl+1>=end.parentOffset)break
   pos=nl+1
  }
  if(tr.docChanged)view.dispatch(tr)
 }
 return true
}
function switchDoc(id,refresh=null){
 hideMathTools()
 popup.hidden=true
 if(editor){
  clearTimeout(timer)
  if(!refresh&&!save())return
  docs[current].top=scroll.scrollTop
  editor.destroy()
 }
 if(!refresh)scanFile(id)
 current=id
 const d=docs[id]
 const body=front.show(d,!d.source&&d.kind==='markdown')
 opening=d.kind==='markdown'?body:null
 baseline=null
 if(!d.source&&d.kind==='markdown'){
  d.unmapped=false
 }
 document.querySelector("base").href=d.base||location.href
 source.hidden=!d.source
 $("raw").classList.toggle("on",!!d.source)
 $("page").hidden=!!d.source
 source.value=d.source?d.content:""
 if(!tabs.includes(id))tabs.push(id)
 editor=new Editor({
  element:$('page'),extensions:[StarterKit.configure({blockquote:false,codeBlock:false,link:{openOnClick:false}}),TaskList,TaskItem.configure({nested:true}),CodeBlockLowlight.configure({lowlight}),...extensions((...args)=>formula(...args,editor)),Numbers,TargetTag,TechRef,ArticleVideo,Markdown],
  content:d.source?'<p></p>':body,contentType:d.source?'html':d.kind||'html',editable:!$('read').classList.contains('on'),
  editorProps:{attributes:{spellcheck:"false"},handleKeyDown(view,event){
   if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.isComposing&&view.editable){
    if(event.altKey&&/^Digit[0-6]$/.test(event.code)){
     if(editor.isActive('codeBlock')||editor.isActive('table'))return true
     const level=Number(event.code.at(-1))
     if(level)editor.commands.setHeading({level})
     else editor.commands.setParagraph()
     return true
    }
    if(!event.altKey&&event.key.toLowerCase()==='k'&&!editor.isActive('codeBlock')){
     editLink(editor,ask)
     return true
    }
   }
   return codeIndent(view,event,prefs.indent)
  },handleDrop(view,event){
   const file=event.dataTransfer.files[0]
   if(!file?.type.startsWith("image/"))return false
   const pos=view.posAtCoords({left:event.clientX,top:event.clientY})
   if(pos)editor.commands.setTextSelection(pos.pos)
   insert(file)
   return true
  },handlePaste(view,event){
   const pic=event.clipboardData.files[0]
   if(!pic?.type.startsWith('image/'))return false
   insert(pic)
   return true
  }},
  onUpdate:change
 })
 // Let trailing paragraphs settle before taking the serialization baseline.
 if(!d.source){
  editor.view.dispatch(editor.state.tr.setMeta('preventUpdate',true).setMeta('addToHistory',false))
  if(opening!==null)baseline=editor.getMarkdown()
 }
 draw()
 stats()
 save()
 weather.open(d.source?null:d)
 scroll.scrollTop=docs[id].top||0
 outline.rebuild()
 if(innerWidth<=800)document.body.classList.add('closed')
 if(refresh){
  if(d.source){source.setSelectionRange(...refresh.selection);source.scrollTop=refresh.sourceTop;if(refresh.focus)source.focus({preventScroll:true})}
  else {const max=editor.state.doc.content.size;editor.commands.setTextSelection({from:Math.min(refresh.selection[0],max),to:Math.min(refresh.selection[1],max)});if(refresh.focus&&editor.isEditable)editor.view.focus()}
  scroll.scrollTop=refresh.top
 }else restoreEditorFocus(true)
}
function removeFromWorkspace(ids){
 if(ids.includes(current)&&!save())return
 for(const id of ids)docs[id].removed=true
 tabs=tabs.filter(id=>!docs[id].removed)
 if(ids.includes(current)){
  const next=tabs.at(-1)??docs.findIndex(d=>!d.removed)
  if(next>=0)switchDoc(next)
  else emptyPage()
 }else draw()
 stash()
}
function workspaceAction(button,ids,key,depth){
 const row=document.createElement('div')
 row.className='tree-row'
 row.dataset.key=key
 if(depth){
  row.classList.add('nested')
  row.style.setProperty('--guide',((depth-1)*17+20)+'px')
 }
 const more=document.createElement('button')
 more.className='tree-more'
 more.title='更多操作'
 more.setAttribute('aria-label',button.textContent+' · 更多操作')
 more.innerHTML=icon('ellipsis')
 button.title=button.textContent
 const actions=anchor=>menu(anchor,[['minus','移出工作区（保留原文件）',()=>removeFromWorkspace(ids)]])
 button.oncontextmenu=e=>{e.preventDefault();actions(e)}
 more.onclick=()=>actions(more)
 row.append(button,more)
 $('tree').append(row)
}
function restoreMenu(){
 const items=docs.flatMap((doc,id)=>doc.removed?[
  ['file-text','恢复 '+[doc.path,doc.name].filter(Boolean).join('/'),()=>{
   delete doc.removed
   folded.clear()
   switchDoc(id)
   draw()
   stash()
  }]
 ]:[])
 menu($('restore'),[['undo-2','全部移回工作区',()=>{
  docs.forEach(d=>delete d.removed)
  folded.clear()
  if(!editor)switchDoc(0)
  else draw()
  stash()
 }],...items])
}
$('restore').onclick=restoreMenu
function emptyPage(){
 front.hide()
 weather.open(null)
 clearTimeout(timer)
 editor?.destroy()
 editor=null
 source.hidden=true
 $('raw').classList.remove('on')
 $('page').hidden=false
 $('page').innerHTML='<button style="margin:80px auto">＋ 新建文档</button>'
 $('page').firstChild.onclick=()=>addDoc()
 $('words').textContent=$('pictures').textContent=$('save').textContent=''
 current=-1
 outline.rebuild()
 draw()
}
function markTabs(){
 const children=$('tabs').children
 tabs.forEach((id,index)=>{
  const d=docs[id]
  const tab=children[index]
  if(!tab)return
  const pending=d?.awaiting||d?.unsaved||current===id&&dirty
  tab.classList.toggle('unsaved',!!pending)
  tab.title=(d.file||d.name)+(pending?' · '+(d.awaiting?'已保留恢复稿，原文件未更新':'尚未保存到文件'):'')
 })
}
function draw(){
 watchWorkspace()
 const selected=docs[current]
 document.title=selected?selected.name+' · 墨页':'墨页 · 技术写作'
 $('save').title=selected?.file||'未绑定原文件；保存时选择文件路径'
 const tree=$('tree')
 const animate=navigationMotion(tree,$('tabs'))
 tree.replaceChildren()
 $('restore').hidden=!docs.some(d=>d.removed)
 const seen=new Set()
 docs.forEach(({name,path,removed},id)=>{
  if(removed)return
  let full='',depth=0
  for(const part of path.split('/').filter(Boolean)){
   full=full?full+'/'+part:part
   const root=docs[id].root||''
   const folder=root+'|'+full
   if(!seen.has(folder)){
    seen.add(folder)
    const b=document.createElement('button')
    b.style.paddingLeft=depth*17+5+'px'
    b.innerHTML=icon(folded.has(folder)?'chevron-right':'chevron-down')+icon('folder')+'<span>'+escape(part)+'</span>'
    b.setAttribute('aria-expanded',String(!folded.has(folder)))
    b.onclick=()=>{if(!folded.delete(folder))folded.add(folder);draw()}
    const prefix=full
    workspaceAction(b,docs.flatMap((doc,index)=>!doc.removed&&(doc.root||'')===root&&(doc.path===prefix||doc.path.startsWith(prefix+'/'))?[index]:[]),'folder:'+folder,depth)
   }
   if(folded.has(folder))return
   depth++
  }
  const b=document.createElement('button')
  b.style.paddingLeft=depth*17+11+'px'
  b.innerHTML=icon('file-text')+'<span>'+escape(name)+'</span>'
  if(id===current){b.className='active';b.setAttribute('aria-current','page')}
  b.onclick=()=>switchDoc(id)
  workspaceAction(b,[id],'file:'+id,depth)
 })
 $('tabs').replaceChildren()
 for(const id of tabs){
  const tab=document.createElement('div')
  tab.dataset.id=id
  tab.className='tab'+(id===current?' selected':'')
  tab.innerHTML=icon('file-text')+'<span>'+escape(docs[id].name)+'</span>'+'<button title="关闭">'+icon('x')+'</button>'
  tab.onclick=()=>{if(id!==current)switchDoc(id)}
  tab.querySelector('button').onclick=e=>{
   e.stopPropagation()
   requestClose(id)
  }
  $('tabs').append(tab)
 }
 paint()
 markTabs()
 $('tabs').querySelector('.selected')?.scrollIntoView({block:'nearest',inline:'nearest'})
 animate()
}
function closeTab(id){
 if(!tabs.includes(id))return
 if(id===current&&!save())return
 tabs=tabs.filter(t=>t!==id)
 if(!tabs.length){emptyPage();return}
 if(id===current)switchDoc(tabs.at(-1))
 else draw()
}
function requestClose(id){
 const d=docs[id]
 if(id===current&&!save())return
 if(!d.awaiting&&!d.unsaved)return closeTab(id)
 const dlg=document.createElement('dialog')
 dlg.id='draftClose'
 dlg.innerHTML='<strong></strong><p></p><div class="row"><button class="drop">放弃修改</button><button class="keep">保留草稿</button><button class="confirm">保存</button></div>'
 dlg.querySelector('strong').textContent='关闭「'+d.name+'」'
 dlg.querySelector('p').textContent=d.file?'原文件尚未更新。保留草稿后，下次启动时可继续编辑。':'草稿已暂存在本机。保留后可以从工作区重新打开。'
 dlg.querySelector('.keep').onclick=()=>{dlg.close();closeTab(id)}
 dlg.querySelector('.drop').onclick=()=>{
  if(d.file){
   try{Object.assign(d,disk('discardDraft',d.file));delete d.external}catch(e){notify(e.message);return}
   delete d.awaiting
   delete d.keepOriginal
  }else{
   if(d.savedDraft)Object.assign(d,d.savedDraft)
   delete d.unsaved
   delete d.savedDraft
   stash()
  }
  dlg.close()
  closeTab(id)
 }
 dlg.querySelector('.confirm').onclick=()=>{
  dlg.close()
  if(id!==current)switchDoc(id)
  if(current!==id)return
  if(d.file){if(save(true))closeTab(id)}
  else if(saveAs())closeTab(id)
 }
 document.body.append(dlg)
 dlg.onclose=()=>dlg.remove()
 dlg.showModal()
 dlg.querySelector('.keep').focus()
}
function addDoc(name='未命名文档',content='<p></p>',kind){
 if(name==='未命名文档'){
  const used=new Set(docs.map(d=>d.name))
  let suffix=2
  while(used.has(name))name='未命名文档 '+suffix++
 }
 docs.push({name,path:'',content,kind})
 switchDoc(docs.length-1)
 editor.commands.focus('start')
}
function menu(anchor,items){
 popup.classList.remove('editing-menu')
 popup.onscroll=popup.onkeydown=null
 popup.replaceChildren()
 popup.hidden=false
 for(const [symbol,title,action] of items){
  const b=document.createElement('button')
  b.innerHTML=icon(symbol)+escape(title)
  b.onclick=()=>{popup.hidden=true;try{action()}finally{restoreEditorFocus()}}
  popup.append(b)
 }
 paint()
 const box=anchor.getBoundingClientRect?.()
 popup.style.left=Math.max(4,Math.min(box?.left??anchor.clientX,innerWidth-popup.offsetWidth-10))+'px'
 popup.style.top=Math.max(4,Math.min(box?.bottom??anchor.clientY,innerHeight-popup.offsetHeight-10))+'px'
}
async function insert(file,replacing=null){
 if(!file||!editor?.isEditable)return
 const doc=docs[current]
 function applyImage(src){
  if(doc!==docs[current]||!editor?.isEditable)return
  if(!replacing)return editor.chain().focus().setImage({src,alt:''}).run()
  const node=replacing.pos<=editor.state.doc.content.size&&editor.state.doc.nodeAt(replacing.pos)
  if(node?.type.name!=='image'||node.attrs.src!==replacing.src)return notify('原图已变化，请重新选择图片')
  editor.chain().focus().setNodeSelection(replacing.pos).updateAttributes('image',{src}).run()
 }
 if(!desktop){
  if(!/^image\/(png|jpe?g|gif|webp|bmp)$/.test(file.type))return notify('请选择常用位图格式')
  const reader=new FileReader()
  reader.onload=()=>applyImage(reader.result)
  reader.readAsDataURL(file)
  return
 }
 if(!doc.file)saveAs()
 if(!doc.file)return
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(doc!==docs[current])return
 const src=disk('image',doc.file,bytes,file.type.split('/')[1])
 applyImage(src)
}

function styles(){$('settings').click()}
const weather=seasons(scroll,$('page'),$('snowToggle'),paint)

function theme(dark){
 weather.repaint()
 document.documentElement.classList.toggle('night',dark)
 const button=$('themeToggle')
 button.title=dark?'切换到日间模式':'切换到夜间模式'
 button.setAttribute('aria-label',button.title)
 button.setAttribute('aria-pressed',String(dark))
 button.innerHTML=icon(dark?'sun':'moon')
 paint()
}
setupPreferences(prefs,{desktop,paintTheme:theme,weather,menu,updateTimers(){
 if(dirty){
  clearTimeout(deadline)
  deadline=null
  if(!prefs.auto)save()
  else scheduleSave()
 }else if(docs[current]?.file)save()
}})
$('newDoc').onclick=$('add').onclick=$('plus').onclick=()=>addDoc()
$('collapse').onclick=$('expand').onclick=toggle
$('leave').onclick=$('focusMode').onclick=()=>document.body.classList.toggle('quiet')

$('photo').onchange=e=>{insert(e.target.files[0]);e.target.value=''}
const imageItem=['image-plus','插入图片',()=>$('photo').click()]

function alignColumn(align){
 const {selection,tr}=editor.state
 const pos=selection.$anchorCell||selection.$from
 let level=pos.depth
 while(level>0&&pos.node(level).type.name!=='tableRow')level--
 if(!level)return
 const column=pos.index(level)
 const start=pos.start(level-1)
 pos.node(level-1).forEach((row,offset)=>{
  if(column>=row.childCount)return
  const cell=row.child(column)
  let at=start+offset+1
  for(let i=0;i<column;i++)at+=row.child(i).nodeSize
  tr.setNodeMarkup(at,null,{...cell.attrs,align})
 })
 editor.view.dispatch(tr)
 editor.commands.focus()
}
import {imageViewer} from './zoom.js'
const previewImage=imageViewer($('page'))
$('page').addEventListener('preview-chart',e=>previewImage(e.target))
$('page').oncontextmenu=e=>{
 if(e.target.closest('.code-tools,.article-player'))return
 if(e.shiftKey){
  if(desktop){e.preventDefault();disk('native')}
  return
 }
 if(!editor?.isEditable)return
 e.preventDefault()
 const run=()=>editor.chain().focus()
 const show=items=>editingMenu(popup,e,items,restoreEditorFocus)
 if(e.target.closest('figure')){
  const pos=editor.view.posAtDOM(e.target.closest('figure'),0)
  editor.commands.setNodeSelection(pos)
  const attrs=editor.state.selection.node.attrs
  const img=e.target.closest('figure').querySelector('img')
  show([['zoom-in','放大查看',()=>previewImage(img)],
   ['image-plus','替换图片',()=>{
    const input=$('photo').cloneNode()
    const owner=editor
    input.onchange=()=>{
     if(owner===editor)insert(input.files[0],{pos,src:attrs.src}).catch(error=>notify(error.message))
    }
    input.click()
   }],
   ['type','修改图注',()=>ask('图注',attrs.alt||'',alt=>run().updateAttributes('image',{alt:alt.replace(/[\[\]\n]/g,'')}).run())],
   ['type','图片宽度',()=>ask('宽度（像素，留空恢复原尺寸）',attrs.width||'',v=>{
    if(!v||Number(v)>0)run().updateAttributes('image',{width:Number(v)||null}).run()
   })],['trash-2','删除图片',()=>run().deleteSelection().run()]])

  return
 }
 const math=e.target.closest('[data-latex]')
 if(math){
  const pos=editor.view.posAtDOM(math,0)
  const node=editor.state.doc.nodeAt(pos)
  if(node?.attrs.latex!==undefined){
   show([['square-function','编辑公式',()=>formula(node.type.name==='blockMath',node,pos,editor)],
    ['copy','复制 LaTeX',()=>copyText(node.attrs.latex)]])
   return
  }
 }
 const point=editor.view.posAtCoords({left:e.clientX,top:e.clientY})
 const {from,to,empty}=editor.state.selection
 if(point&&(empty||point.pos<from||point.pos>to))editor.commands.setTextSelection(point.pos)
 const panel=e.target.closest('.code-panel')
 if(panel){
  const lang=panel.querySelector('select')
  const options=Array.from(lang.options,option=>[null,option.textContent,()=>{
   lang.value=option.value
   lang.dispatchEvent(new Event('change'))
  },{checked:option.selected}])
  const code=panel.querySelector('pre code')
  const rows=[['braces','切换语言',options],['copy','复制代码',()=>copyText(code.textContent)]]
  if(panel.classList.contains('is-diagram'))rows.push(['pencil','编辑图表',()=>panel.querySelector('.diagram-edit').click()])
  else{
   const toggle=mode=>{
    panel.classList.remove(mode==='wrap-code'?'number-code':'wrap-code')
    panel.classList.toggle(mode)
    panel.dispatchEvent(new Event('toggle-lines'))
   }
   rows.push(['list-ordered','显示行号',()=>toggle('number-code'),{checked:panel.classList.contains('number-code')}],
    ['wrap-text','自动换行',()=>toggle('wrap-code'),{checked:panel.classList.contains('wrap-code')}],
    ['type','转换为正文',()=>run().setParagraph().run()])
  }
  show([...rows,null,['search','查找与替换',()=>findDoc(false,true),{key:'Ctrl H'}]])
  return
 }
 show(formatItems(editor,{ask,notice,alignColumn,insertItems:insertionItems(),find:()=>findDoc(false,true)}))
}
document.addEventListener('pointerdown',e=>{if(!popup.contains(e.target))popup.hidden=true})
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return
 if((e.ctrlKey||e.metaKey)&&['f','h'].includes(e.key.toLowerCase())){
  e.preventDefault()
  popup.hidden=true
  findDoc(e.shiftKey,e.key.toLowerCase()==='h')
  return
 }
 if(e.key==='Escape'){
  const wasOpen=!popup.hidden
  popup.hidden=true
  if(!wasOpen)document.body.classList.remove('quiet')
  if(wasOpen)restoreEditorFocus()
 }
 if(e.ctrlKey){
  const fn={s:()=>docs[current]?.file&&!e.shiftKey?save(true):saveAs(),o:()=>$("openFile").click(),n:()=>addDoc(),f:e.shiftKey?()=>$('search').click():null}[e.key.toLowerCase()]
  if(fn){e.preventDefault();fn()}
 }
})
function disk(op,...args){
 const result=window.disk(op,...args)
 if(result.error)throw Error(result.error)
 return result.value
}
window.addEventListener('error',e=>{if(e.error)notify(e.message)})
window.receiveDocs?.(openDocs)
window.receiveFileChanges?.(scanWorkspace)
window.addEventListener('focus',()=>{watchWorkspace();scanWorkspace()})
function openDocs(files){
 for(const doc of files){
  const existing=docs.findIndex(d=>d.file===doc.file)
  if(existing>=0){
   if(!save())return
   // Reopening a clean tab reads the current original instead of an old
   // in-memory snapshot. Never replace an unsaved recovery with disk data.
   const target=docs[existing]
   if(!target.awaiting&&!target.unsaved){
    if(externalEnabled)scanFile(existing,true)
    else Object.assign(target,disk('reload',target.file))
    delete target.keepOriginal
   }
   delete docs[existing].removed
   docs[existing].path=doc.path
   docs[existing].root=doc.root
   docs[existing].source=false
   switchDoc(existing)
   continue
  }
  docs.push(doc)
  switchDoc(docs.length-1)
 }
}
function saveAs(){
 if(!editor)return
 const d=docs[current]
 if(!desktop){
  const link=document.createElement('a')
  link.download=d.name+'.md'
  link.href=URL.createObjectURL(new Blob([markdown()],{type:'text/markdown'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),3000)
  if(!save())return false
  delete d.unsaved
  delete d.savedDraft
  stash()
  markTabs()
  return true
 }
 const previous=d.file
 let next
 try{next=disk('saveAs',d.name,markdown(),previous)}catch(e){notify(e.message);restoreEditorFocus();return false}
 if(!next){restoreEditorFocus();return false}
 delete d.awaiting
 delete d.unsaved
 delete d.savedDraft
 if(previous){
  try{Object.assign(d, disk('reload',previous));delete d.external}catch{d.removed=true}
  delete d.keepOriginal
  dirty=false
  openDocs([next])
  restoreEditorFocus(true)
  return true
 }
 Object.assign(d,next,{source:false})
 dirty=false
 stash()
 switchDoc(current)
 return true
}
function markdown(){
 if(!source.hidden){
  // Textarea normalizes CRLF in the DOM; keep the original line ending on disk.
  return docs[current]?.content?.includes('\r\n')?source.value.replace(/\n/g,'\r\n'):source.value
 }
 const raw=editor.getMarkdown()
 if(baseline===null)return front.join(raw)
 return front.join(preserve(opening,baseline,raw,()=>{docs[current].unmapped=true}))
}
const source=$('source')
const restoreEditorFocus=installFocusRecovery({getEditor:()=>editor,getDoc:()=>docs[current],getSource:()=>source,popup})
import { createOutline } from './outline.js'
const outline=createOutline({scroll,source,getEditor:()=>editor})
function toggleSource(){
 if(!editor)return
 if(!source.hidden){
  const d=docs[current]
  d.source=false
  switchDoc(current)
  return
 }
 if(!save())return
 const d=docs[current]
 source.value=d.kind==='markdown'?d.content:editor.getMarkdown()
 d.source=true
 weather.open(null)
 front.hide()
 source.hidden=false
 source.readOnly=!editor.isEditable
 $('page').hidden=true
 outline.rebuild()
 $('raw').classList.add('on')
 source.focus()
}
function change(){
 if(!editor)return
 outline.change()
 dirty=true
 markTabs()
 $('save').textContent='正在暂存…'
 scheduleSave()
}
function scheduleSave(){
 clearTimeout(timer)
 const autosave=()=>{if(save())stats()}
 timer=setTimeout(autosave,prefs.auto?prefs.delay:600)
 deadline??=setTimeout(autosave,prefs.auto?prefs.interval:10000)
}
source.onkeydown=e=>{
 if(e.key!=='Tab'||source.readOnly||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 document.execCommand('insertText',false,' '.repeat(prefs.indent))
}
source.oninput=change
function ask(title,value,action){
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<form><strong></strong><input><div class="row"><button type="button" class="end">取消</button><button class="confirm">确定</button></div></form>'
 const input=dialog.querySelector('input')
 dialog.querySelector('strong').textContent=title
 input.value=value
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();dialog.close();action(input.value)}
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
 input.select()
}
function notice(type){
 const chain=editor.chain().focus()
 if(editor.isActive('blockquote'))chain.updateAttributes('blockquote',{notice:type}).run()
 else chain.setBlockquote().updateAttributes('blockquote',{notice:type}).run()
}
function tools(anchor){
 menu(anchor,insertionItems(true))
}
function insertionItems(full=false){
 const run=()=>editor.chain().focus()
 return [
  ['link','插入链接',()=>editLink(editor,ask),{key:'Ctrl K'}],
  ['file-text','YAML 文档属性',()=>front.modify()],
  ['quote','引用图、表或公式',()=>referencePicker(editor)],
  ['code','Mermaid 图表',()=>diagramEditor(editor)],
  ['type','行内公式',()=>formula(false,null,null,editor)],
  ['type','独立公式',()=>formula(true,null,null,editor)],
  ...(full?Object.entries(labels).map(([type,title])=>['quote',title+'块',()=>notice(type)]):[]),
  imageItem,
  ...(full?[['check','任务清单',()=>run().toggleTaskList().run()]]:[]),
  ['list','插入表格',()=>run().insertTable({rows:3,cols:3,withHeaderRow:true}).run()],
  ['code','代码块',()=>run().toggleCodeBlock().run()],
  ['minus','分隔线',()=>run().setHorizontalRule().run()]
 ]
}
function historyMenu(){
 const doc=docs[current]
 if(!doc?.file)return notify('请先将文档保存到磁盘')
 const versions=disk('history',doc.file)
 if(!versions.length)return notify('首次修改文件后，这里会保留修改前的版本。')
 menu($('more'),versions.map(v=>['file-text',new Date(v.time).toLocaleString(),()=>addDoc(doc.name+' 旧稿',v.raw,'markdown')]))
}
import {createSearch} from './search.js'
import {exportHTML} from './export-html.js'
import {inspect} from './preflight.js'
import {generateJSON} from '@tiptap/core'
function searchText(d,id){
 if(id===current&&dirty)return markdown()
 if(d.kind==='markdown')return d.content
 if(id===current)return markdown()
 const json=typeof d.content==='string'?generateJSON(d.content,editor.extensionManager.extensions):d.content
 return editor.markdown.serialize(json)
}
import {indexFile,rewrite} from './rendered-search.js'
const showSearch=createSearch({
 writeBack:()=>prefs.auto,
 getDocs:()=>docs,active:()=>current,raw:searchText,
 index:(doc,id,before)=>indexFile(editor,doc,id,current,before),
 jump(id,hit){
  docs[id].source=false
  if(current!==id||!source.hidden)switchDoc(id)
  if(current!==id||!source.hidden||!hit)return
  const {pos,end,atom}=hit
  if(atom)editor.commands.setNodeSelection(pos)
  else editor.commands.setTextSelection({from:pos,to:end})
  editor.view.focus()
  const el=atom?editor.view.nodeDOM(pos):null
  const target=el?.querySelector('figcaption')||el
  const rect=target?target.getBoundingClientRect():editor.view.coordsAtPos(pos)
  scroll.scrollTop+=rect.top-scroll.getBoundingClientRect().top-scroll.clientHeight*.36
 },
 apply(chosen){
  if(!editor?.isEditable)throw Error('请先退出阅读模式')
  for(const {id,doc,before} of chosen){
   if(doc.removed||docs[id]!==doc||searchText(doc,id)!==before)throw Error('内容已改变，请重新搜索')
   if(doc.keepOriginal)throw Error('请先另存冲突文档')
  }
  for(const group of chosen)group.after=rewrite(group,editor)
  const files=chosen.filter(g=>g.doc.file)
  const drafts=chosen.filter(g=>!g.doc.file)
  const old=localStorage.getItem(key)
  const originals=drafts.map(({doc})=>[doc,doc.content,doc.kind])
  try{
   for(const {doc,after} of drafts)Object.assign(doc,{content:after,kind:'markdown'})
   if(drafts.length)stash()
   if(files.length&&prefs.auto&&files.some(g=>g.doc.awaiting))throw Error('请先手动保存恢复稿')
   if(files.length)disk(prefs.auto?'replaceFiles':'draftBatch',files.map(({doc,before,after})=>({file:doc.file,before,after})))
  }catch(e){
   for(const [doc,content,kind] of originals)Object.assign(doc,{content,kind})
   if(drafts.length){
    if(old===null)localStorage.removeItem(key)
    else localStorage.setItem(key,old)
   }
   throw e
  }
  for(const {doc,after} of files){
   doc.content=after
   if(!prefs.auto)doc.awaiting=true
  }
  markTabs()
  const changed=chosen.find(g=>g.id===current)
  if(changed){
   changed.doc.source=false
   switchDoc(current)
  }
 }
})
function findDoc(all=true,replace=false){
 if(editor&&!save())return
 const first=docs.findIndex(d=>!d.removed)
 if(first<0)return
 if(!editor)switchDoc(first)
 showSearch(all,replace)
}
$('raw').onclick=toggleSource
$('insert').onclick=()=>{if(editor?.isEditable&&source.hidden)tools($('insert'))}
$('folder').onclick=()=>{
 try{openDocs(disk('folder'))}catch(e){notify(e.message)}finally{restoreEditorFocus(true)}
}
$('openFile').onclick=()=>{
 try{const doc=disk('open');if(doc)openDocs([doc])}catch(e){notify(e.message)}finally{restoreEditorFocus(true)}
}
function preflight(preview){
 if(!editor)return
 if(!source.hidden)toggleSource()
 if(source.hidden)inspect(editor,docs[current],disk,exportHTML,preview).catch(e=>notify(e.message))
}
const checkItem=['check','导出前检查',()=>preflight(true)]
const htmlItem=['download','导出单文件 HTML',()=>preflight(false)]
function compactTools(){
 const items=[]
 if(!$('raw').getClientRects().length)items.push(['code',source.hidden?'Markdown 源码':'返回排版编辑',toggleSource])
 if(!$('focusMode').getClientRects().length)items.push(['maximize','专注写作',()=>$('focusMode').click()])
 if(!$('style').getClientRects().length)items.push(['type','排版',()=>$('style').click()])
 return items
}
$('search').onclick=()=>findDoc()
$('more').onclick=()=>menu($('more'),[
 ...compactTools(),
 ['folder-open','打开 Markdown',()=>$('openFile').click()],
 ['folder','打开文件夹',()=>$('folder').click()],
 ['check','保存　Ctrl S',()=>docs[current]?.file?save(true):saveAs()],
 ['download','另存为 Markdown',saveAs],
 checkItem,htmlItem,
 ['undo-2','打开历史版本',historyMenu],
 ['settings','偏好设置',styles]
])
$('read').onclick=()=>{
 const read=$('read').classList.toggle('on')
 editor?.setEditable(!read,false)
 for(const b of $('page').querySelectorAll('.is-diagram .diagram-edit'))b.hidden=read
 front.refresh()
 source.readOnly=read
}
if(!desktop){
 $('folder').hidden=true
 $('openFile').title='导入 Markdown 副本（浏览器离线版无法自动写回原路径）'
 $('openFile').onclick=()=>$('file').click()
 $('file').onchange=async event=>{
  const file=event.target.files[0]
  if(file)addDoc(file.name.replace(/\.md$/i,''),await file.text(),'markdown')
  event.target.value=''
 }
 $('more').onclick=()=>menu($('more'),[
 ...compactTools(),
  ['folder-open','打开 Markdown',()=>$('openFile').click()],
  ['download','下载 Markdown',saveAs],checkItem,htmlItem,['settings','偏好设置',styles]
 ])
}
window.addEventListener('beforeunload',event=>{if(dirty&&!save())event.preventDefault()})
if(!docs.some(d=>!d.removed)){tabs=[];emptyPage()}
else switchDoc(docs[current]&&!docs[current].removed?current:docs.findIndex(d=>!d.removed))





