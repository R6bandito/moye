import {notify} from './focus-restore.js'
export function imageViewer(page){
 const dialog=document.createElement('dialog')
 dialog.id='photoView'
 dialog.setAttribute('aria-label','图片预览')
 dialog.innerHTML='<div class="photo-stage"><img draggable="false" alt=""></div><div class="photo-bar"><button title="缩小" aria-label="缩小">−</button><output></output><button title="放大" aria-label="放大">＋</button><button title="原始尺寸">1:1</button><button title="适应窗口">适应窗口</button><button title="关闭预览（Esc）" aria-label="关闭预览">×</button></div><div class="photo-label"></div>'
 document.body.append(dialog)
 const stage=dialog.querySelector('.photo-stage')
 const photo=stage.querySelector('img')
 const [minus,plus,actual,fit,close]=dialog.querySelectorAll('button')
 const percent=dialog.querySelector('output')
 let scale,x,y,drag,fitted,opening
 function render(){
  opening?.cancel()
  const dx=Math.max(0,(photo.naturalWidth*scale-stage.clientWidth)/2)
  const dy=Math.max(0,(photo.naturalHeight*scale-stage.clientHeight)/2)
  x=Math.min(dx,Math.max(-dx,x))
  y=Math.min(dy,Math.max(-dy,y))
  photo.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
  percent.textContent=Math.round(scale*100)+'%'
  stage.classList.toggle('movable',!!(dx||dy))
  plus.disabled=scale>=10
  minus.disabled=scale<=minScale()
 }
 function fitScale(){
  return Math.min(stage.clientWidth/photo.naturalWidth,stage.clientHeight/photo.naturalHeight,1)
 }
 function minScale(){return Math.min(fitScale(),.1)}
 function center(auto){
  fitted=auto
  scale=auto?fitScale():1
  x=y=0
  render()
 }
 function zoom(ratio,e){
  fitted=false
  const next=Math.min(10,Math.max(minScale(),scale*ratio))
  const rect=stage.getBoundingClientRect()
  const px=e?e.clientX-rect.left-rect.width/2:0
  const py=e?e.clientY-rect.top-rect.height/2:0
  x=px+(x-px)*next/scale
  y=py+(y-py)*next/scale
  scale=next
  render()
 }
 function preview(img){
  if(!img.naturalWidth)return notify('图片还未载入，请检查图片路径')
  photo.alt=img.alt
  photo.src=img.currentSrc||img.src
  dialog.querySelector('.photo-label').textContent=img.alt
  dialog.showModal()
  const from=img.getBoundingClientRect()
  function show(){
   if(!dialog.open)return
   center(true)
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||!from.width)return
   const to=photo.getBoundingClientRect()
   const dx=from.left-to.left+(from.width-to.width)/2
   const dy=from.top-to.top+(from.height-to.height)/2
   const start='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+from.width/photo.naturalWidth+')'
   opening=photo.animate([{transform:start,borderRadius:'12px'},{transform:photo.style.transform,borderRadius:'0px'}],{duration:190,easing:'cubic-bezier(.2,.72,.25,1)'})
  }
  if(photo.naturalWidth)show()
  else photo.onload=show
  close.focus({preventScroll:true})
 }
 function isPreview(e){
  return e.button===0&&e.target.matches('figure img')&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey
 }
 // Avoid a ProseMirror selection transaction when simply inspecting a picture.
 page.addEventListener('mousedown',e=>{
  if(!isPreview(e))return
  e.preventDefault()
  e.stopPropagation()
 },true)
 page.addEventListener('click',e=>{
  if(!isPreview(e))return
  e.preventDefault()
  e.stopPropagation()
  preview(e.target)
 },true)
 minus.onclick=()=>zoom(.8)
 plus.onclick=()=>zoom(1.25)
 actual.onclick=()=>center(false)
 fit.onclick=()=>center(true)
 close.onclick=()=>dialog.close()
 dialog.onclose=()=>{
  if(dialog.open)return
  drag=null
  opening?.cancel()
  photo.onload=null
  photo.removeAttribute('src')
 }
 dialog.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(1.25)
  else if(e.key==='-')zoom(.8)
  else if(e.key==='0')center(true)
  else return
  e.preventDefault()
 }
 stage.onwheel=e=>{
  e.preventDefault()
  const sensitivity=e.deltaMode ? .08 : .0024
  zoom(Math.exp(-Math.sign(e.deltaY)*Math.min(.26,Math.abs(e.deltaY)*sensitivity)),e)
 }
 stage.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag={id:e.pointerId,left:e.clientX-x,top:e.clientY-y,moved:false}
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.left,dy=e.clientY-drag.top
  if(Math.hypot(dx-x,dy-y)>3)drag.moved=true
  if(!drag.moved)return
  x=dx;y=dy
  render()
 }
 stage.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  const r=photo.getBoundingClientRect()
  if(!drag.moved){
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
   else if(scale>=1.99)center(true)
   else zoom(Math.max(2,Math.min(4,1/scale)),e)
  }
  drag=null
 }
 stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null}
 new ResizeObserver(()=>{if(dialog.open&&photo.naturalWidth)fitted?center(true):render()}).observe(stage)
 return preview
}
