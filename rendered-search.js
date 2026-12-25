import {splitHeader} from './metadata.js'
import katex from 'katex'
import {Transform} from '@tiptap/pm/transform'
import {DOMParser as PMParser} from '@tiptap/pm/model'
import {preserve} from './preserve.js'

// Index the same node positions used by the editor. Formulae and images are
// atomic selections; the URL and the TeX stored on a node are never targets.
function mathPart(node){
 const dom=document.createElement('span')
 try{
  katex.render(node.attrs.latex,dom,{output:'html',maxSize:20,maxExpand:800,throwOnError:true})
  return {math:dom,label:dom.textContent.replaceAll('\u200b','')}
 }catch{return {math:null,label:'公式'}}
}
function indexDoc(model){
 const blocks=[]
 function add(type,pos,level){
  const block={type,pos,level,text:'',parts:[]}
  blocks.push(block)
  return block
 }
 function append(block,node,pos){
  const offset=block.text.length
  if(node.isText){
   const tags=node.marks.map(m=>({bold:'b',italic:'em',code:'code',strike:'s',underline:'u',link:'span'})[m.type.name]).filter(Boolean)
   block.parts.push({offset,pos,length:node.text.length,tags})
   block.text+=node.text
  }else if(node.type.name==='image'){
   block.text+=node.attrs.alt||''
   block.parts.push({offset,pos,length:block.text.length-offset,image:true})
  }else if(node.type.name==='inlineMath'||node.type.name==='blockMath'){
   const {math,label}=mathPart(node)
   block.text+=label
   block.parts.push({offset,pos,length:label.length,formula:true,math})
  }else{
   block.text+='\n'
   block.parts.push({offset,pos,length:1,break:true})
  }
 }
 model.descendants((node,pos)=>{
  const name=node.type.name
  if(name==='image'||name==='blockMath'){
   append(add(name==='image'?'图注':'公式',pos),node,pos)
   return false
  }
  if(!node.isTextblock)return
  const resolved=model.resolve(pos)
  let type='正文'
  for(let d=resolved.depth;d>0;d--){
   const parent=resolved.node(d)
   const t=parent.type.name
   if(t==='tableRow'){type='表格';break}
   if(t==='blockquote')type=parent.attrs.notice?'提示块':'引用'
   if(t==='listItem')type='列表'
  }
  if(name==='heading')type='标题'
  if(name==='codeBlock')type='代码'
  const block=add(type,pos,node.attrs.level)
  node.forEach((child,offset)=>append(block,child,pos+1+offset))
  return false
 })
 return blocks
}

export function indexFile(editor,d,id,current,raw){
 let model
 if(id===current&&!d.source)model=editor.state.doc
 else if(d.kind==='markdown')model=editor.schema.nodeFromJSON(editor.markdown.parse(splitHeader(raw).body))
 else if(typeof d.content==='string'){
  const template=document.createElement('template')
  template.innerHTML=d.content
  model=PMParser.fromSchema(editor.schema).parse(template.content)
 }else model=editor.schema.nodeFromJSON(d.content)
 return {model,blocks:indexDoc(model)}
}

export function findRendered(file,pattern,replace){
 const {blocks}=file.index
 const hits=[]
 for(const block of blocks){
  let cursor=0
  for(const m of block.text.matchAll(pattern)){
   const offset=m.index,length=m[0].length
   while(cursor+1<block.parts.length&&block.parts[cursor+1].offset<=offset)cursor++
   const first=block.parts[cursor]
   let last=first
   while(last.offset+last.length<offset+length)last=block.parts[++cursor]
   // Do not flatten mixed marks or formula nodes during a batch edit.
   const atom=first.image||first.formula
   const editable=first===last&&!first.formula&&!first.break
   const pos=atom?first.pos:first.pos+offset-first.offset
   const end=last.image||last.formula?last.pos+1:last.pos+offset+length-last.offset
   hits.push({block,offset,length,pos,end,atom,editable,part:first})
  }
 }
 const edits=hits.filter(h=>h.editable&&h.block.text.slice(h.offset,h.offset+h.length)!==replace)
 return {...file,hits,edits,replace,pattern}
}

export function preview(hit,replacing,value){
 const {block,offset,length}=hit
 const root=document.createElement('span')
 root.className='snippet'
 if(block.level)root.classList.add('heading')
 if(block.type==='代码')root.classList.add('program')
 const start=Math.max(0,offset-32)
 const end=Math.min(block.text.length,offset+length+46)
 if(start)root.append('…')
 let shown=false
 for(const part of block.parts){
  const a=Math.max(start,part.offset),b=Math.min(end,part.offset+part.length)
  if(b<=a)continue
  let wrap=root
  for(const tag of part.tags||[]){
   const child=document.createElement(tag)
   wrap.append(child)
   wrap=child
  }
  const matched=a<offset+length&&b>offset
  if(part.formula){
   if(matched)wrap=wrap.appendChild(document.createElement('mark'))
   wrap.append(part.math?part.math.cloneNode(true):'公式')
   continue
  }
  if(!matched){wrap.append(block.text.slice(a,b));continue}
  wrap.append(block.text.slice(a,Math.max(a,offset)))
  const edit=replacing&&hit.editable
  const old=document.createElement(edit?'del':'mark')
  old.textContent=block.text.slice(Math.max(a,offset),Math.min(b,offset+length))
  wrap.append(old)
  if(edit&&!shown){
   const ins=document.createElement('ins')
   ins.textContent=value||'删除'
   wrap.append(' → ',ins)
   shown=true
  }
  if(b>offset+length)wrap.append(block.text.slice(offset+length,b))
 }
 if(end<block.text.length)root.append('…')
 if(replacing&&!hit.editable)root.append('（仅定位）')
 return root
}

export function rewrite(group,editor){
 const {before:documentText,index,edits,replace,pattern}=group
 const {body:before,header}=splitHeader(documentText)
 const tr=new Transform(index.model)
 for(let i=edits.length-1;i>=0;i--){
  const {part,pos,end,offset,length}=edits[i]
  const node=tr.doc.nodeAt(pos)
  if(part.image){
   const alt=node.attrs.alt
   tr.setNodeMarkup(pos,null,{...node.attrs,alt:alt.slice(0,offset)+replace+alt.slice(offset+length)})
  }else if(replace)tr.replaceWith(pos,end,editor.schema.text(replace,node.marks))
  else tr.delete(pos,end)
 }
 const parse=raw=>editor.schema.nodeFromJSON(editor.markdown.parse(raw))
 // Prefer a byte-local edit only when reparsing proves it touched exactly the intended nodes.
 const direct=before.replace(pattern,()=>replace)
 if(parse(direct).eq(tr.doc))return header+direct
 const serialize=model=>editor.markdown.serialize(model.toJSON())
 let mismatch=false
 const result=preserve(before,serialize(index.model),serialize(tr.doc),()=>{mismatch=true})
 if(mismatch||!parse(result).eq(tr.doc)||group.doc.file&&group.doc.protected)
  throw Error(group.doc.name+' 含有无法保留的格式，请单独编辑。')
 return header+result
}
