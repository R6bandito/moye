import {notify} from './focus-restore.js'
import {Extension,Node} from '@tiptap/core'
import katex from 'katex'
import {Markdown} from '@tiptap/markdown'
import {Plugin,PluginKey} from '@tiptap/pm/state'
import {Decoration,DecorationSet} from '@tiptap/pm/view'

const types={image:'图',table:'表',blockMath:'式'}
const key=new PluginKey('technicalNumbers')
const valid=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)
const name=(type,n)=>type==='blockMath'?'式（'+n+'）':types[type]+' '+n

// Keep the persistent key on the target node. The visible number is derived
// from document order and never participates in undo or autosave.
function scan(doc){
 const items=[],refs=[],byId=new Map(),counts={image:0,table:0,blockMath:0}
 doc.descendants((node,pos)=>{
  const type=node.type.name
  if(type==='techRef'){refs.push({node,pos});return}
  if(!Object.hasOwn(types,type))return
  const id=node.attrs.techId
  const label=name(type,++counts[type])
  const title=type==='image'?(node.attrs.alt||'').replace(/^图\s*\d+\s*/,''):
   type==='table'?node.firstChild?.textContent:node.attrs.latex
  const item={pos,type,id,label,title,node}
  items.push(item)
  if(valid(id))byId.set(id,byId.has(id)?null:item)
 })
 const dec=[]
 for(const item of items){
  const {node,pos,label}=item
  const attrs={'data-number':label}
  if(item.type==='image')attrs.style='--figure-label:"'+label+'　"'
  dec.push(Decoration.node(pos,pos+node.nodeSize,attrs))
 }
 for(const ref of refs){
  const {node,pos}=ref
  const {target,kind}=node.attrs
  const obj=byId.get(target)
  ref.ok=obj?.type===kind
  ref.label=ref.ok?obj.label:(types[kind]||'引用')+(byId.has(target)?'编号冲突':'已缺失')
  dec.push(Decoration.node(pos,pos+node.nodeSize,{'data-label':ref.label,'data-broken':String(!ref.ok)}))
 }
 return {items,refs,byId,decorations:DecorationSet.create(doc,dec)}
}

export const Numbers=Extension.create({
 name:'technicalNumbers',
 addGlobalAttributes(){
  return [{types:Object.keys(types),attributes:{techId:{
   default:null,parseHTML:el=>el.getAttribute('data-tech-id'),
   renderHTML:a=>valid(a.techId)?{'data-tech-id':a.techId}:{}
  }}}]
 },
 addProseMirrorPlugins(){
  return [new Plugin({
   key,
   state:{
    init:(_,state)=>scan(state.doc),
    apply(tr,old){
     if(!tr.docChanged)return old
     if(!old.items.length&&!old.refs.length&&!tr.steps.some(step=>step.slice?.content?.size))return old
     return scan(tr.doc)
    }
   },
   props:{decorations:s=>key.getState(s).decorations}
  })]
 }
})

export const TechRef=Node.create({
 name:'techRef',inline:true,group:'inline',atom:true,selectable:true,
 addAttributes(){return {target:{default:''},kind:{default:'image'}}},
 parseHTML(){return [{tag:'span[data-tech-ref]'}]},
 renderHTML({node}){
  return ['span',{'data-tech-ref':'',target:node.attrs.target,kind:node.attrs.kind,contenteditable:'false'}]
 },
 markdownTokenizer:{
  name:'techRef',level:'inline',start:s=>s.indexOf('{{ref:'),
  tokenize(s){
   const m=s.match(/^\{\{ref:(image|table|blockMath):([a-f0-9-]{36})\}\}/)
   if(m)return {type:'techRef',raw:m[0],kind:m[1],target:m[2]}
  }
 },
 parseMarkdown:t=>({type:'techRef',attrs:{kind:t.kind,target:t.target}}),
 renderMarkdown:n=>'{{ref:'+n.attrs.kind+':'+n.attrs.target+'}}'
})

// An invisible standalone Markdown comment travels with the block on disk.
// In the editor the ID is an attribute, so deleting the block deletes its ID.
export const TargetTag=Node.create({
 name:'techTag',group:'block',atom:true,
 addAttributes(){return {uid:{default:''}}},
 renderHTML(){return ['span',{hidden:'hidden'}]},
 markdownTokenizer:{
  name:'techTag',level:'block',start:s=>s.indexOf('<!--moye-id:'),
  tokenize(s){
   const m=s.match(/^<!--moye-id:([a-f0-9-]{36})-->[ \t]*(?:\r?\n|$)/)
   if(m)return {type:'techTag',raw:m[0],uid:m[1]}
  }
 },
 parseMarkdown:t=>({type:'techTag',attrs:{uid:t.uid}}),
 renderMarkdown:n=>'<!--moye-id:'+n.attrs.uid+'-->'
})
function mapLabels(node,writing){
 if(!node.content?.length)return node
 const content=[]
 for(const child of node.content){
  const id=child.attrs?.techId
  if(writing&&valid(id))content.push({type:'techTag',attrs:{uid:id}})
  const tag=content.at(-1)
  let next=mapLabels(child,writing)
  if(!writing&&tag?.type==='techTag'&&Object.hasOwn(types,child.type)){
   content.pop()
   next={...next,attrs:{...next.attrs,techId:tag.attrs.uid}}
  }
  content.push(next)
 }
 return {...node,content}
}
export const TechnicalMarkdown=Markdown.extend({
 onBeforeCreate(){
  this.parent()
  const manager=this.editor.markdown
  const parse=manager.parse.bind(manager),serialize=manager.serialize.bind(manager)
  manager.parse=raw=>raw.includes('<!--moye-id:')?mapLabels(parse(raw),false):parse(raw)
  manager.serialize=json=>serialize(mapLabels(json,true))
  const content=this.editor.options.content
  if(content?.type==='doc')this.editor.options.content=mapLabels(content,false)
 }
})

export function numbering(editor){return key.getState(editor.state)}
export function referencePicker(editor){
 const {items,byId}=numbering(editor)
 const dialog=document.createElement('dialog')
 dialog.className='ref-picker'
 const title=document.createElement('strong')
 title.textContent='插入编号引用'
 const close=document.createElement('button')
 close.textContent='关闭'
 close.onclick=()=>dialog.close()
 dialog.append(title,close)
 if(!items.length)dialog.append('先插入一张图片、一个表格或一条独立公式。')
 for(const {type,id,label,title:description,pos,node} of items){
  const button=document.createElement('button')
  const name=document.createElement('b')
  name.textContent=label
  button.append(name)
  if(type==='blockMath'){
   const preview=document.createElement('span')
   preview.className='equation-preview'
   try{katex.render(description,preview,{maxSize:12,maxExpand:800,output:'html'})}
   catch{preview.textContent='公式预览不可用'}
   button.append(preview)
  }else if(type==='table'){
   const cells=[]
   node.firstChild?.forEach(cell=>cells.push(cell.textContent))
   button.append(cells.join(' · ').slice(0,70)||'空表格')
  }else button.append(description?.slice(0,70)||'无图注')
  button.onclick=()=>{
   if(editor.isDestroyed)return dialog.close()
   const uid=valid(id)&&byId.get(id)?id:crypto.randomUUID()
   const chain=editor.chain().focus()
   if(uid!==id)chain.command(({tr})=>{
    tr.setNodeMarkup(pos,null,{...node.attrs,techId:uid})
    return true
   })
   dialog.close()
   const ok=chain.insertContent({type:'techRef',attrs:{target:uid,kind:type}}).run()
   if(!ok)notify('请将光标放在正文段落中')
  }
  dialog.append(button)
 }
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
}
