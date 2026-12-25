import {notify} from './focus-restore.js'
import katex from 'katex'
import { Mathematics } from '@tiptap/extension-mathematics'
import { TableKit } from '@tiptap/extension-table'
import Blockquote from '@tiptap/extension-blockquote'
import Image from '@tiptap/extension-image'
export const labels={TIP:'提示',NOTE:'说明',WARNING:'警告',IMPORTANT:'重要',CAUTION:'注意'}
const Quote=Blockquote.extend({
 addAttributes(){return {notice:{default:null,renderHTML:a=>a.notice?{'data-notice':a.notice}:{}}}},
 parseMarkdown(token,h){
  const node=this.parent(token,h)
  const p=node.content?.[0]
  const first=p?.content?.[0]
  const match=first?.text?.match(/^\[!(TIP|NOTE|WARNING|IMPORTANT|CAUTION)\](?:\r?\n|$)/)
  if(match){
   node.attrs={notice:match[1]}
   first.text=first.text.slice(match[0].length)
   if(!first.text)p.content.shift()
   if(!p.content.length&&node.content.length>1)node.content.shift()
  }
  return node
 },
 renderMarkdown(node,h){
  const body=this.parent(node,h)
  return node.attrs?.notice?'> [!'+node.attrs.notice+']\n'+body:body
 }
})
const Pic=Image.extend({
 parseMarkdown(token,h){
  const node=this.parent(token,h)
  const match=node.attrs.alt.match(/\|(\d+)$/)
  if(match){
   node.attrs.width=Number(match[1])
   node.attrs.alt=node.attrs.alt.slice(0,-match[0].length)
  }
  return node
 },
 renderMarkdown(node,h){
  const a=node.attrs
  const alt=(a.alt||'')+(a.width?'|'+a.width:'')
  return this.parent({...node,attrs:{...a,alt,src:a.src.replaceAll(' ','%20')}},h)
 },
 addNodeView(){
  return ({node})=>{
   const dom=document.createElement('figure')
   const img=document.createElement('img')
   img.src=node.attrs.src
   img.alt=node.attrs.alt||''
   if(node.attrs.width)img.width=node.attrs.width
   dom.append(img)
   if(img.alt){
    const caption=document.createElement('figcaption')
    caption.textContent=img.alt.replace(/^图\s*\d+[　 \t]+/,'')
    dom.append(caption)
   }
   return {dom}
  }
 }
})
export function extensions(edit){
 return [TableKit,Quote,Pic.configure({allowBase64:!window.disk}),Mathematics.configure({
  katexOptions:{throwOnError:false,maxSize:20,maxExpand:800},
  inlineOptions:{onClick:(n,p)=>edit(false,n,p)},
  blockOptions:{onClick:(n,p)=>edit(true,n,p)}
 })]
}
export function formula(block,node,pos,editor){
 if(!editor?.isEditable)return
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<form><strong>数学公式</strong><select><option>独立公式</option><option>行内公式</option></select><textarea placeholder="输入 LaTeX" spellcheck="false"></textarea><section></section><div class="row"><button type="button" class="end">取消</button><button class="confirm">确定</button></div></form>'
 const [form,select,input,preview]=dialog.querySelectorAll('form,select,textarea,section')
 input.value=node?.attrs.latex??'\\frac{a}{b}'
 select.selectedIndex=block?0:1
 select.disabled=!!node
 const render=()=>{
  try{
   if(!input.value.trim()||input.value.includes('$'))throw Error('请输入不含 $ 分隔符的公式')
   katex.render(input.value,preview,{displayMode:!select.selectedIndex,maxSize:20,maxExpand:800})
   form.querySelector('.confirm').disabled=false
  }catch(e){
   preview.textContent=e.message
   form.querySelector('.confirm').disabled=true
  }
 }
 input.oninput=select.onchange=render
 form.querySelector('button').onclick=()=>dialog.close()
 form.onsubmit=e=>{
  e.preventDefault()
  const type=select.selectedIndex?'InlineMath':'BlockMath'
  const chain=editor.chain().focus()
  const latex=input.value.trim()
  dialog.close()
  if(!chain[(node?'update':'insert')+type]({latex,pos}).run())notify('请将光标放在正文段落中')
 }
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog)
 render()
 dialog.showModal()
 input.select()
}

