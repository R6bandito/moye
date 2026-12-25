import {confirmWithFocus} from './focus-restore.js'
import {parseDocument,isMap} from 'yaml'

function read(text){
 const result=parseDocument(text,{schema:'core',prettyErrors:true,logLevel:'silent',uniqueKeys:true})
 const problem=result.errors[0]
 if(problem)return {error:problem.message.split('\n')[0]}
 if(result.contents&&!isMap(result.contents))return {error:'请按“字段: 值”的形式填写文档属性'}
 const rows=[]
 for(const p of result.contents?.items||[]){
  const key=String(p.key?.value??'')
  const v=p.value
  const value=isMap(v)?text.slice(v.range[0],v.range[1]).trim():
   Array.isArray(v?.items)?v.items.map(t=>t?.value??t?.key?.value??'…').join('、'):String(v?.source??v?.value??'')
  rows.push({key,value})
 }
 return {rows}
}

// Keep the exact delimiters, comments, BOM and line endings when editing the body.
export function splitHeader(raw){
 if(typeof raw!=='string'||!/^\uFEFF?---[ \t]*\r?\n/.test(raw))return {header:'',body:raw}
 const match=raw.match(/^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(^(?:---|\.\.\.)[ \t]*(?:\r?\n|$))/m)
 if(!match||match.index!==0)return {header:'',body:raw}
 const data=match[2]
 if(data.trim()&&!/^(?:[^#\s][^\n]*?:(?:\s|$)|\{)/m.test(data))return {header:'',body:raw}
 return {header:match[0],body:raw.slice(match[0].length),data:data.replace(/\r?\n$/,'')}
}

export function metadata(onEdit){
 const bar=document.createElement('div')
 bar.id='docMeta'
 bar.hidden=true
 const fold=document.createElement('button')
 fold.className='meta-fold'
 const edit=document.createElement('button')
 edit.textContent='编辑'
 edit.className='meta-edit'
 const details=document.createElement('dl')
 details.hidden=true
 bar.append(fold,edit,details)
 const page=document.getElementById('page')
 page.before(bar)
 let header='',data='',owner
 function refresh(){
  bar.hidden=!header
  edit.hidden=document.getElementById('read').classList.contains('on')
  if(!header)return
  const {rows,error}=read(data)
  fold.replaceChildren()
  const badge=document.createElement('b')
  badge.textContent='YAML'
  const summary=document.createElement('span')
  summary.textContent=error?'格式待修正':(rows.find(row=>row.key==='title')?.value||'文档属性')+'　·　'+rows.length+' 项'
  fold.setAttribute('aria-expanded',String(!details.hidden))
  fold.append(badge,summary)
  details.replaceChildren()
  if(error)details.textContent=error
  else for(const {key,value} of rows){
   const dt=document.createElement('dt'),dd=document.createElement('dd')
   dt.textContent=key
   dd.textContent=value||'—'
   details.append(dt,dd)
  }
 }
 fold.onclick=()=>{details.hidden=!details.hidden;refresh()}
 function show(doc,enabled){
  owner=doc
  const parsed=splitHeader(doc.content)
  header=enabled?parsed.header:''
  data=enabled?parsed.data||'':''
  details.hidden=true
  refresh()
  return parsed.body
 }
 function modify(){
  if(!owner||document.getElementById('read').classList.contains('on'))return
  const doc=owner
  const dialog=document.createElement('dialog')
  dialog.id='metaForm'
  dialog.innerHTML='<form><strong>YAML 文档属性</strong><small>填写字段即可，首尾分隔线会自动补上。</small><textarea aria-label="文档属性" spellcheck="false"></textarea><span role="status"></span><div class="row"><button type="button" class="remove">移除文档头</button><button class="cancel" type="button">取消</button><button class="confirm">应用</button></div></form>'
  const input=dialog.querySelector('textarea')
  const apply=dialog.querySelector('.confirm')
  input.value=header?data:'title: '+JSON.stringify(owner.name)+'\ntags: []\nstatus: 草稿'
  function validate(){
   const result=read(input.value)
   const error=/^(?:---|\.\.\.)\s*$/m.test(input.value)?'请去掉首尾分隔线':result.error
   dialog.querySelector('[role=status]').textContent=error||result.rows.length+' 个属性'
   apply.disabled=!!error
   return !error
  }
  function commit(remove){
   if(doc!==owner)return dialog.close()
   const ending=doc.content.includes('\r\n')?'\r\n':'\n'
   const bom=(header||doc.content).startsWith('\uFEFF')?'\uFEFF':''
   data=remove?'':input.value
   header=remove?'':bom+'---'+ending+data.replaceAll('\n',ending)+(data.endsWith('\n')?'':ending)+'---'+ending
   details.hidden=false
   refresh()
   onEdit()
   dialog.close()
  }
  input.oninput=validate
  validate()
  dialog.querySelector('.cancel').onclick=()=>dialog.close()
  dialog.querySelector('.remove').hidden=!header
  dialog.querySelector('.remove').onclick=()=>{if(confirmWithFocus('移除文档开头的 YAML 属性？'))commit(true)}
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(validate())commit(false)}
  document.body.append(dialog)
  dialog.onclose=()=>dialog.remove()
  dialog.showModal()
  input.focus()
 }
 edit.onclick=modify
 return {show,refresh,modify,hide(){bar.hidden=true;owner=null},join(body){
  if(!header)return body
  const bom=body.startsWith('\uFEFF')?'\uFEFF':''
  const end=header.includes('\r\n')?'\r\n':'\n'
  return (header.startsWith('\uFEFF')?'':bom)+header+(!header.endsWith('\n')&&body?end:'')+body.slice(bom.length)
 }}
}
