import {confirmWithFocus} from './focus-restore.js'
import {findRendered,preview} from './rendered-search.js'
const el=id=>document.getElementById(id)
const create=(tag,label)=>{
 const node=document.createElement(tag)
 node.textContent=label
 return node
}

export function createSearch({getDocs,raw,index,jump,apply,active,writeBack}){
 const dialog=el('finder'),query=el('query'),replacement=el('replacement')
 const scope=el('scope'),compare=el('compare'),results=el('matches'),status=el('resultCount')
 const action=el('applyEdits'),caseBox=el('matchCase')
 let files=[],groups=[],timer
 const allFiles=create('button','全选文档')
 action.before(allFiles)
 allFiles.onclick=()=>{
  const select=groups.some(g=>g.check&&!g.check.disabled&&!checked(g))
  for(const group of groups)if(group.check&&!group.check.disabled)group.check.checked=select
  count()
 }
 const checked=g=>g.check?.checked
 function count(){
  const chosen=groups.filter(checked)
  const n=chosen.reduce((acc,g)=>acc+g.edits.length,0)
  action.disabled=!n
  allFiles.hidden=!compare.checked||scope.value!=='all'||!groups.length
  allFiles.textContent=groups.some(g=>g.check&&!g.check.disabled&&!checked(g))?'全选文档':'清空选择'
  action.textContent='替换选中的 '+n+' 处'
 }
 function render(){
  clearTimeout(timer)
  results.replaceChildren()
  action.hidden=!compare.checked
  replacement.hidden=!compare.checked
  groups=[]
  if(!query.value){status.textContent='查找可见文字，点击结果在正文中定位';count();return}
  const pattern=new RegExp(query.value.replace(/[.*+?^$()|[\]\\]/g,'\\$&'),caseBox.checked?'gu':'giu')
  const fragment=document.createDocumentFragment()
  let total=0
  for(const file of files){
   if(scope.value==='one'&&file.id!==active())continue
   file.before??=raw(file.doc,file.id)
   file.index??=index(file.doc,file.id,file.before)
   const group=findRendered(file,pattern,replacement.value)
   if(!group.hits.length&&(compare.checked||!file.doc.name.match(pattern)))continue
   const {doc,id,before,hits}=group
   groups.push(group)
   total+=hits.length
   const section=document.createElement('section')
   const head=create('label','')
   if(compare.checked){
    const check=document.createElement('input')
    check.type='checkbox'
    check.disabled=!group.edits.length
    check.checked=!check.disabled&&scope.value==='one'
    check.onchange=count
    head.append(check)
    group.check=check
   }
   const title=create('strong',[doc.path,doc.name].filter(Boolean).join(' / '))
   title.title=doc.file||title.textContent
   head.append(title,create('small',hits.length+' 处'))
   section.append(head)
   if(!hits.length){
    const open=create('button','标题匹配 · 打开文档')
    open.onclick=()=>{dialog.close();jump(id)}
    section.append(open)
   }
   let cursor=0
   function more(){
    const end=Math.min(cursor+40,hits.length)
    while(cursor<end){
     const hit=hits[cursor++]
     const row=document.createElement('button')
     row.append(create('small',hit.block.type),preview(hit,compare.checked,replacement.value))
     row.onclick=()=>{dialog.close();jump(id,hit)}
     section.append(row)
    }
    if(cursor<hits.length){
     const next=create('button','再看 '+Math.min(40,hits.length-cursor)+' 处')
     next.onclick=()=>{next.remove();more()}
     section.append(next)
    }
   }
   more()
   fragment.append(section)
  }
  status.textContent=groups.length+' 篇文档 · '+total+' 处匹配'+(compare.checked?' · 只替换可编辑文字，保留链接地址和公式':'')
  if(!groups.length)status.textContent='没有匹配的文档'
  results.append(fragment)
  count()
 }
 for(const field of [query,replacement,scope,caseBox,compare]){
  field.oninput=()=>{
   action.disabled=true
   clearTimeout(timer)
   timer=setTimeout(render,field===query||field===replacement?130:0)
  }
 }
 dialog.onclose=()=>{
  // Closing fires asynchronously and may arrive after the next search opens.
  if(dialog.open)return
  clearTimeout(timer)
  results.replaceChildren()
  files=groups=[]
 }
 el('endSearch').onclick=()=>dialog.close()
 query.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){
   e.preventDefault()
   render()
   if(!compare.checked)results.querySelector('button')?.click()
  }
 }
 action.onclick=()=>{
  const selected=groups.filter(checked)
  const num=selected.reduce((sum,g)=>sum+g.edits.length,0)
  const onDisk=selected.filter(g=>g.doc.file).length
  const notice=onDisk&&writeBack()?'将写回 '+onDisk+' 个磁盘文件，原文保留在历史版本中。':
   onDisk?'将更新恢复稿，原文件保持原样。':'将更新本地草稿。'
  if(!num||!confirmWithFocus('确定替换 '+selected.length+' 篇中的 '+num+' 处吗？'+notice))return
  try{
   apply(selected)
   dialog.close()
   el('save').textContent='已替换 '+selected.length+' 篇中的 '+num+' 处'+(onDisk&&!writeBack()?' · 恢复稿未写回':'')
  }catch(e){status.textContent=e.message}
 }
 return (all=true,replace=false)=>{
  files=getDocs().flatMap((doc,id)=>{
   if(doc.removed)return []
   return [{doc,id}]
  })
  scope.value=all?'all':'one'
  scope.disabled=active()<0
  compare.checked=replace
  dialog.showModal()
  render()
  query.focus()
  query.select()
 }
}
