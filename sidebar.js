export function setupSidebar(){
 const grip=document.getElementById('sideGrip')
 const sidebar=grip.closest('aside')
 const key='moye-sidebar-width'
 function resize(px){
  document.body.style.setProperty('--sidebar',Math.max(1,px)+'px')
 }
 const saved=Number(localStorage.getItem(key))
 if(saved>0)resize(saved)
 function remember(){
  localStorage.setItem(key,String(sidebar.offsetWidth))
 }
 function update(){
  const small=innerWidth<=800
  grip.setAttribute('aria-valuemin',small?185:200)
  grip.setAttribute('aria-valuemax',Math.round(small?innerWidth*.85:Math.min(600,innerWidth*.55)))
  grip.setAttribute('aria-valuenow',sidebar.offsetWidth)
 }
 new ResizeObserver(update).observe(sidebar)
 let drag
 grip.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  e.preventDefault()
  drag={id:e.pointerId,x:e.clientX,width:sidebar.offsetWidth}
  grip.setPointerCapture(e.pointerId)
  document.body.classList.add('resizing')
 }
 grip.onpointermove=e=>{
  if(drag?.id===e.pointerId)resize(drag.width+e.clientX-drag.x)
 }
 grip.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return
  drag=null
  document.body.classList.remove('resizing')
  remember()
 }
 grip.ondblclick=()=>{
  document.body.style.removeProperty('--sidebar')
  localStorage.removeItem(key)
 }
 grip.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  resize(sidebar.offsetWidth+(e.key==='ArrowLeft'?-16:16))
  remember()
 }
}
