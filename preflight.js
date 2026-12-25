import {notify} from './focus-restore.js'
import {numbering} from './numbering.js'

function fragmentId(href){
 try{return decodeURIComponent(href.slice(1))}catch{return href.slice(1)}
}
function slug(value){
 return value.normalize('NFC').trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu,'').replace(/\s+/g,'-')
}
export function chapters(model){
 const names=new Set(),ids=new Set(),headings=[]
 model.descendants((n,pos)=>{
  if(n.type.name!=='heading')return
  const title=n.textContent.trim()
  const stem=slug(title)||'section'
  let id=stem,i=0
  while(ids.has(id))id=stem+'-'+(++i)
  ids.add(id)
  names.add(id)
  names.add(title)
  headings.push({title,id,pos})
 })
 return {names,ids,headings}
}
export function resolveSection(href,chapters){
 const fragment=fragmentId(href)
 if(chapters.ids.has(fragment))return fragment
 return chapters.headings.find(h=>h.title===fragment)?.id||fragment
}

function jump(editor,from,to,atom){
 if(editor.isDestroyed)return
 if(atom)editor.commands.setNodeSelection(from)
 else editor.commands.setTextSelection({from,to})
 editor.view.focus()
 const rect=atom?editor.view.nodeDOM(from)?.getBoundingClientRect():editor.view.coordsAtPos(from)
 const scroll=document.getElementById('scroll')
 if(rect)scroll.scrollTop+=rect.top-scroll.getBoundingClientRect().top-scroll.clientHeight*.32
}
function decode(src){
 const img=new Image()
 img.src=src
 return img.decode()
}
export async function inspect(editor,doc,disk,exporter,preview=false){
 const model=editor.state.doc
 const {refs,items,byId}=numbering(editor)
 const info=chapters(model)
 const problems=[]
 const assets=new Map()
 const images=[]
 const links=[]
 function problem(title,desc,from,to,atom=true){
  problems.push({title,desc,from,to,atom})
 }
 const diagrams=[...editor.view.dom.querySelectorAll('.is-diagram .diagram-view')]
 await Promise.all(diagrams.map(el=>el.pending))
 if(editor.isDestroyed||editor.state.doc!==model)return notify('文档已切换或修改，请重新检查')
 for(const box of diagrams){
  if(box.querySelector('img'))continue
  const desc=box.textContent.slice(0,150)
  problems.push({title:'Mermaid 图表有误',desc,fix(){
   box.scrollIntoView({block:'center'})
   box.closest('.code-panel').querySelector('.diagram-edit')?.click()
  }})
 }
 for(const r of refs)if(!r.ok)problem('失效引用',r.label+' · 重新选择目标或删除这条引用',r.pos)
 for(const item of items){
  if(item.id&&byId.get(item.id)===null)problem('编号冲突',item.label+' · 存在重复的引用标识',item.pos)
  if(item.type==='image')images.push(item)
 }
 model.descendants((n,pos)=>{
  if(!n.isText)return
  const href=n.marks.find(m=>m.type.name==='link')?.attrs.href
  if(!href?.startsWith('#')||href==='#')return
  const last=links.at(-1)
  if(last?.end===pos&&last.href===href)last.end+=n.nodeSize
  else links.push({href,pos,end:pos+n.nodeSize})
 })
 for(const {href,pos,end} of links){
  if(!info.ids.has(resolveSection(href,info)))problem('章节不存在',fragmentId(href),pos,end,false)
 }
 for(const {pos,node,label} of images){
  const src=node.attrs.src
  try{
   if(assets.has(src))continue
   const data=/^data:image\/(?:png|jpeg|gif|webp|svg\+xml|bmp|avif)[;,]/i.test(src)?src:
    window.disk&&src?disk('asset',doc.file,src):null
   if(!data)throw Error()
   await decode(data)
   assets.set(src,data)
  }catch{
   problem('图片无法嵌入',label+' · '+(src?.startsWith('data:')?'图片数据损坏':src||'图片路径为空'),pos)
  }
 }
 if(editor.isDestroyed||editor.state.doc!==model)return notify('文档已切换或修改，请重新检查')
 const exportNow=()=>{
  if(editor.isDestroyed||editor.state.doc!==model)return notify('正文已变化，请重新检查')
  exporter(editor,doc,disk,assets,info)
 }
 if(!problems.length&&!preview)return exportNow()
 const dialog=document.createElement('dialog')
 dialog.className='ref-picker audit'
 const title=document.createElement('strong')
 title.textContent=problems.length?'导出前检查 · '+problems.length+' 处需要处理':'导出前检查通过'
 const summary=document.createElement('p')
 summary.textContent=images.length+' 张图片 · '+diagrams.length+' 张图表 · '+links.length+' 处页内章节链接 · '+refs.length+' 处编号引用'
 dialog.append(title,summary)
 for(const issue of problems){
  const button=document.createElement('button')
  const label=document.createElement('b')
  label.textContent=issue.title
  button.append(label,issue.desc)
  button.onclick=()=>{
   dialog.close()
   if(editor.isDestroyed||editor.state.doc!==model)return
   if(issue.fix)issue.fix()
   else jump(editor,issue.from,issue.to,issue.atom)
  }
  dialog.append(button)
 }
 const footer=document.createElement('div')
 footer.className='row'
 const close=document.createElement('button')
 close.textContent='关闭'
 close.onclick=()=>dialog.close()
 footer.append(close)
 if(problems.length){
  const tip=document.createElement('small')
  tip.textContent='点击问题定位到正文，修正后重新导出。'
  dialog.append(tip)
 }else{
  const download=document.createElement('button')
  download.className='confirm'
  download.textContent='导出单文件 HTML'
  download.onclick=()=>{dialog.close();exportNow()}
  footer.append(download)
 }
 dialog.append(footer)
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
}
