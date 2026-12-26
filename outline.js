import {marked} from 'marked'

export function createOutline({scroll,source,getEditor}){
 const list=document.getElementById('outline')
 const tree=document.getElementById('workspaceTab')
 const outline=document.getElementById('outlineTab')
 let entries=[],active,frame,timer,requested

 function highlight(){
  frame=0
  if(list.hidden||!entries.length)return
  const top=(source.hidden?scroll:source).getBoundingClientRect().top+65
  let lo=0,hi=entries.length
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(entries[mid].element.getBoundingClientRect().top<=top)lo=mid+1
   else hi=mid
  }
  const host=source.hidden?scroll:source
  if(requested&&!requested.scrolling&&Math.abs(requested.top-host.scrollTop)>1)requested=null
  const next=requested?.button||entries[Math.max(0,lo-1)].button
  if(active===next)return
  active?.removeAttribute('aria-current')
  active=next
  active.setAttribute('aria-current','location')
  if(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight)
   list.scrollTop=active.offsetTop-list.clientHeight*.35
 }
 function follow(){
  if(!frame&&!list.hidden)frame=requestAnimationFrame(highlight)
 }
 function jump(entry){
  const editor=getEditor()
  if(!editor)return
  const host=source.hidden?scroll:source
  if(source.hidden){
   const pos=editor.view.posAtDOM(entry.element,0)
   editor.commands.setTextSelection(pos)
   editor.view.dom.focus({preventScroll:true})
  }else{
   source.focus({preventScroll:true})
   source.setSelectionRange(entry.offset,entry.offset)
  }
  const top=host.scrollTop+entry.element.getBoundingClientRect().top-host.getBoundingClientRect().top-28
  const smooth=source.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const target={top:Math.max(0,Math.min(host.scrollHeight-host.clientHeight,top)),button:entry.button,scrolling:smooth}
  requested=target
  host.scrollTo({top:target.top,behavior:smooth?'smooth':'instant'})
  if(smooth){
   const finish=()=>{
    host.removeEventListener('scrollend',finish)
    if(requested!==target)return
    target.scrolling=false
    if(Math.abs(host.scrollTop-target.top)<2)entry.element.animate([
     {backgroundColor:'rgba(197,128,78,.18)'},{backgroundColor:'transparent'}
    ],{duration:720})
    follow()
   }
   if(Math.abs(host.scrollTop-target.top)<1)finish()
   else host.addEventListener('scrollend',finish,{once:true})
  }
  if(innerWidth<=800)document.body.classList.add('closed')
  follow()
 }
 // Mirror wrapping, including blank lines, without changing the source selection.
 const mirror=document.createElement('div')
 mirror.style.cssText='position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;white-space:pre-wrap;overflow-wrap:anywhere'
 document.body.append(mirror)
 function sourceEntries(){
  const style=getComputedStyle(source)
  for(const prop of ['font','padding','letterSpacing','tabSize','lineHeight'])mirror.style[prop]=style[prop]
  mirror.style.width=source.clientWidth+'px'
  const result=[]
  let start=0,offset=0
  mirror.style.top=source.getBoundingClientRect().top-source.scrollTop+'px'
  const raw=source.value
  for(const token of marked.lexer(raw)){
   if(token.type==='heading'){
    const element=document.createElement('span')
    mirror.append(raw.slice(start,offset),element)
    start=offset
    result.push({element,offset,level:token.depth,title:token.text})
   }
   offset+=token.raw.length
  }
  return result
 }
 function rebuild(){
  clearTimeout(timer)
  entries=[]
  active=null
  requested=null
  mirror.replaceChildren()
  list.replaceChildren()
  const editor=getEditor()
  if(list.hidden)return
  if(editor){
   if(source.hidden){
    for(const el of editor.view.dom.querySelectorAll('h1,h2,h3,h4,h5,h6')){
     entries.push({element:el,level:Number(el.tagName[1]),title:el.textContent})
    }
   }else entries=sourceEntries()
  }
  if(!entries.length){
   const msg=document.createElement('p')
   msg.textContent=editor?'输入 # 和空格添加标题':'打开文档查看大纲'
   list.append(msg)
   return
  }
  const base=Math.min(...entries.map(e=>e.level))
  for(const entry of entries){
   const b=document.createElement('button')
   b.style.paddingLeft=10+(entry.level-base)*14+'px'
   b.textContent=entry.title.trim()||'未命名标题'
   b.title='H'+entry.level+'　'+b.textContent
   b.onclick=()=>jump(entry)
   entry.button=b
   list.append(b)
  }
  follow()
 }
 function select(show){
  tree.closest('aside').classList.toggle('outlining',show)
  tree.setAttribute('aria-pressed',String(!show))
  outline.setAttribute('aria-pressed',String(show))
  list.hidden=!show
  rebuild()
 }
 tree.onclick=()=>select(false)
 outline.onclick=()=>select(true)
 scroll.addEventListener('scroll',follow)
 source.addEventListener('scroll',()=>{
  mirror.style.top=source.getBoundingClientRect().top-source.scrollTop+'px'
  follow()
 })
 new ResizeObserver(()=>source.hidden?follow():rebuild()).observe(source)
 return {rebuild,change(){
  clearTimeout(timer)
  if(!list.hidden)timer=setTimeout(rebuild,180)
 }}
}
