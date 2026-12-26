import {copyText} from './editing-menu.js'
import {formula} from './writing.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const glide={duration:185,easing:'cubic-bezier(.2,.72,.25,1)'}

function visibleRows(tree){
 const first=Math.max(0,Math.floor(tree.scrollTop/36)-1)
 const rows=new Map()
 const end=Math.min(tree.children.length,first+Math.ceil(tree.clientHeight/36)+2)
 for(let i=first;i<end;i++){
  const row=tree.children[i]
  rows.set(row.dataset.key,{row,top:row.getBoundingClientRect().top})
 }
 return rows
}

// Measure the old navigation before draw() replaces its nodes. The editor is
// never animated on input, and only the visible part of a large tree moves.
export function navigationMotion(tree,tabs){
 if(reduced.matches||!tabs.children.length)return ()=>{}
 const oldRows=visibleRows(tree)
 const oldActive=tree.querySelector('.active')?.getBoundingClientRect()
 const oldTabs=new Map([...tabs.children].map(tab=>[tab.dataset.id,{tab,rect:tab.getBoundingClientRect()}]))
 const selected=tabs.querySelector('.selected')
 const line=selected?.getBoundingClientRect()
 const scrollTop=tree.scrollTop
 return ()=>{
  tree.scrollTop=scrollTop
  const rows=visibleRows(tree)
  for(const [key,{row,top}] of rows){
   const old=oldRows.get(key)?.row
   const previous=oldRows.get(key)?.top
   const folder=row.querySelector('[aria-expanded]')
   if(folder&&old&&folder.ariaExpanded!==old.firstElementChild.ariaExpanded){
    const angle=folder.ariaExpanded==='true'?-90:90
    folder.querySelector('svg').animate([{transform:'rotate('+angle+'deg)'},{transform:'none'}],glide)
   }
   if(previous===undefined)row.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],glide)
   else if(previous!==top)row.animate([{transform:'translateY('+(previous-top)+'px)'},{transform:'none'}],glide)
   const active=row.querySelector('.active')
   if(active&&oldActive&&previous===top&&oldActive.top!==top){
    active.style.setProperty('--move-y',oldActive.top-top+'px')
    active.classList.add('moving')
   }
  }
  const tabItems=[...tabs.children]
  const rects=tabItems.map(tab=>tab.getBoundingClientRect())
  for(const [index,tab] of tabItems.entries()){
   const rect=rects[index]
   const previous=oldTabs.get(tab.dataset.id)?.rect
   const shift=previous?previous.left-rect.left:0
   if(!previous)tab.animate([{opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0)'}],glide)
   else if(shift)tab.animate([{transform:'translateX('+shift+'px)'},{transform:'none'}],glide)
   if(line&&rect.width&&tab.classList.contains('selected')&&selected.dataset.id!==tab.dataset.id){
    tab.style.setProperty('--move-x',line.left-rect.left-shift+'px')
    tab.style.setProperty('--stretch',line.width/rect.width)
    tab.classList.add('moving')
    const body=document.querySelector('#page .tiptap')
    if(body)body.animate([{opacity:.72},{opacity:1}],{duration:110})
   }
  }
  const remaining=new Set(tabItems.map(tab=>tab.dataset.id))
  for(const [id,{tab:ghost,rect}] of oldTabs){
   if(remaining.has(id)||!rect.width)continue
   ghost.inert=true
   ghost.className='tab closing-tab'
   ghost.style.cssText='left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px'
   document.body.append(ghost)
   ghost.animate([{opacity:.8,clipPath:'inset(0)'},{opacity:0,clipPath:'inset(0 100% 0 0)'}],glide).onfinish=()=>ghost.remove()
  }
 }
}

// One thumbnail per loaded asset, never per video frame. If the local
// origin prevents pixel reads, the regular gentle night filter still works.
export function setupMediaTone(page){
 const sample=document.createElement('canvas')
 sample.width=sample.height=12
 const ctx=sample.getContext('2d',{willReadFrequently:true})
 function classify(media,source){
  if(!media.isConnected||!ctx)return
  try{
   ctx.clearRect(0,0,12,12)
   ctx.drawImage(source,0,0,12,12)
   const pixels=ctx.getImageData(0,0,12,12).data
   let bright=0
   for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]>160&&pixels[i]+pixels[i+1]+pixels[i+2]>605)bright++
   }
   media.classList.toggle('dark-media',bright<42)
  }catch{
   sample.width=12
  }
 }
 page.addEventListener('load',event=>{
  const media=event.target
  if(media.matches('figure img,.diagram-view img,.article-player img'))classify(media,media)
 },true)
 page.addEventListener('loadedmetadata',event=>{
  const media=event.target
  if(!media.matches('.article-player video'))return
  if(media.poster){
   const image=new Image()
   image.onload=()=>classify(media,image)
   image.src=media.poster
  }else media.addEventListener('loadeddata',()=>classify(media,media),{once:true})
 },true)
}

// A floating tool strip keeps controls outside ProseMirror and copied math.
export function setupMathTools(page,getEditor){
 const tools=document.createElement('div')
 tools.className='math-actions'
 tools.hidden=true
 tools.innerHTML='<button title="编辑公式">编辑</button><button title="复制 LaTeX">复制 LaTeX</button>'
 document.body.append(tools)
 const [edit,copy]=tools.children
 let target,timer
 function hide(){
  tools.hidden=true
  target=null
 }
 function leave(){
  clearTimeout(timer)
  timer=setTimeout(hide,160)
 }
 page.addEventListener('pointerover',e=>{
  const math=e.target.closest('[data-latex]')
  if(!math||e.buttons||e.pointerType==='touch')return
  clearTimeout(timer)
  if(target===math)return
  target=math
  edit.hidden=!getEditor()?.isEditable
  tools.hidden=false
  const rect=math.getBoundingClientRect()
  const top=rect.top-tools.offsetHeight-4
  tools.style.left=Math.max(6,Math.min(innerWidth-tools.offsetWidth-8,rect.right-tools.offsetWidth))+'px'
  tools.style.top=(top>52?top:rect.bottom+4)+'px'
 })
 page.addEventListener('pointerout',e=>{
  if(target&&!target.contains(e.relatedTarget))leave()
 })
 tools.onpointerenter=()=>clearTimeout(timer)
 tools.onpointerleave=leave
 tools.onmousedown=e=>e.preventDefault()
 edit.onclick=()=>{
  const editor=getEditor()
  if(target?.isConnected&&editor?.isEditable){
   const pos=editor.view.posAtDOM(target,0)
   const node=editor.state.doc.nodeAt(pos)
   if(node?.attrs.latex!==undefined)formula(node.type.name==='blockMath',node,pos,editor)
  }
  hide()
 }
 copy.onclick=()=>{
  if(target?.isConnected)copyText(target.dataset.latex)
  hide()
 }
 document.addEventListener('pointerdown',e=>{if(!tools.contains(e.target))hide()},true)
 document.addEventListener('keydown',hide,true)
 document.addEventListener('scroll',hide,true)
 window.addEventListener('resize',hide)
 return hide
}
