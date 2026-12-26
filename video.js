import {Node} from '@tiptap/core'

// Read only media paths and control values. Never mount the article's HTML.
function asset(value){
 if(!value||/^[a-z][\w+.-]*:|^[\\/]{2}/i.test(value.trim()))return ''
 try{
  const url=new URL(value,document.baseURI)
  if(url.protocol==='file:'&&!url.host)return url.href
 }catch{}
 return ''
}

function player(raw){
 const html=new DOMParser().parseFromString(raw,'text/html')
 const source=html.querySelector('video')
 const dom=document.createElement('div')
 dom.className='article-player'
 dom.contentEditable='false'
 const video=document.createElement('video')
 video.controls=true
 video.playsInline=true
 video.preload='metadata'
 video.setAttribute('aria-label',source.getAttribute('aria-label')||'视频')
 const poster=asset(source.getAttribute('poster'))
 if(poster)video.poster=poster
 const tools=document.createElement('div')
 tools.className='play-tools'
 const status=document.createElement('div')
 status.setAttribute('role','status')
 dom.append(video,tools,status)
 const caption=html.querySelector('figcaption')
 if(caption){
  const note=document.createElement('div')
  note.className='play-note'
  for(const child of caption.childNodes){
   if(child.nodeType===3)note.append(child.textContent)
  }
  note.textContent=note.textContent.trim().replace(/\s*·\s*$/,'')
  dom.append(note)
 }
 let end=null,start=0,frame=null,dead=false
 const loop=document.createElement('input')
 loop.type='checkbox'
 function play(){
  video.play().catch(error=>{
   if(!dead&&error.name!=='AbortError'&&!video.error)status.textContent='请点击视频播放。'
  })
 }
 function check(){
  if(end===null||video.seeking||video.paused||video.currentTime<end)return
  if(loop.checked)video.currentTime=start
  else{
   video.pause()
   video.currentTime=end
   end=null
  }
 }
 function tick(){
  frame=null
  check()
  if(!video.paused&&end!==null)frame=requestAnimationFrame(tick)
 }
 video.onplaying=()=>{
  status.textContent=''
  if(frame===null)tick()
 }
 video.ontimeupdate=check
 video.onended=()=>{
  if(loop.checked){
   video.currentTime=start
   play()
  }
 }
 const toggle=document.createElement('button')
 toggle.type='button'
 toggle.className='play-toggle'
 function updateToggle(){
  toggle.classList.toggle('playing',!video.paused)
  toggle.title=video.paused?'播放':'暂停'
  toggle.setAttribute('aria-label',toggle.title)
 }
 toggle.onclick=()=>video.paused?play():video.pause()
 video.addEventListener('play',updateToggle)
 video.addEventListener('pause',updateToggle)
 updateToggle()
 tools.append(toggle)
 const rates=html.querySelectorAll('[data-video-rate] option')
 if(rates.length){
  const speed=document.createElement('select')
  speed.setAttribute('aria-label','播放速度')
  for(const option of rates){
   const rate=Number(option.value)
   if(rate>=0.25&&rate<=4)speed.add(new Option(rate+'×',String(rate),false,rate===1))
  }
  speed.onchange=()=>video.playbackRate=Number(speed.value)
  tools.append('速度 ',speed)
 }
 if(html.querySelector('[data-video-loop]')){
  const label=document.createElement('label')
  label.append(loop,' 循环所选段落')
  tools.append(label)
 }
 const chapters=document.createElement('div')
 chapters.className='play-chapters'
 for(const item of html.querySelectorAll('button[data-video-start]')){
  const from=Number(item.dataset.videoStart)
  const to=item.hasAttribute('data-video-end')?Number(item.dataset.videoEnd):null
  if(!Number.isFinite(from)||from<0||to!==null&&(!Number.isFinite(to)||to<=from))continue
  const button=document.createElement('button')
  button.type='button'
  button.textContent=item.textContent.trim()
  button.setAttribute('aria-pressed',String(!chapters.childElementCount))
  button.onclick=()=>{
   for(const other of chapters.children)other.setAttribute('aria-pressed',String(other===button))
   start=from
   end=to
   video.currentTime=start
   play()
   if(frame===null)tick()
  }
  chapters.append(button)
 }
 if(chapters.childElementCount)tools.append(chapters)
 function fallback(){
  if(dead||video.hidden)return
  video.pause()
  tools.hidden=true
  video.hidden=true
  const gif=asset(html.querySelector('a[href$=".gif" i]')?.getAttribute('href'))
  const image=document.createElement('img')
  image.alt='动画预览'
  image.onload=()=>{status.textContent=image.src===poster?'视频无法播放，已显示静态总览。':'视频无法播放，已显示原始 GIF。'}
  image.onerror=()=>{
   if(image.src!==poster&&poster)image.src=poster
   else{
    image.remove()
    status.textContent='视频和预览图加载失败，请检查文件路径。'
   }
  }
  if(gif||poster){
   image.src=gif||poster
   video.after(image)
  }
  status.textContent=gif?'视频无法播放，尝试显示原始 GIF。':'视频无法播放，请检查文件路径和格式。'
 }
 video.onerror=fallback
 for(const tag of [source,...source.querySelectorAll('source[src]')]){
  const url=asset(tag.getAttribute('src'))
  if(!url)continue
  const track=document.createElement('source')
  track.src=url
  video.append(track)
 }
 if(video.childElementCount){
  video.lastElementChild.onerror=fallback
  video.load()
 }else fallback()
 return {dom,stopEvent:()=>true,ignoreMutation:()=>true,destroy(){
  dead=true
  cancelAnimationFrame(frame)
  video.pause()
  video.replaceChildren()
  video.load()
 }}
}

export const ArticleVideo=Node.create({
 name:'articleVideo',group:'block',atom:true,
 addAttributes(){return {raw:{default:''}}},
 renderHTML({node}){return ['div',{'data-video-block':''},node.attrs.raw]},
 markdownTokenizer:{
  name:'articleVideo',level:'block',
  start:s=>s.search(/^ {0,3}<(?:figure|video)\b/im),
  tokenize(s){
   const match=s.match(/^ {0,3}<(figure|video)\b[^>]*>[\s\S]*?<\/\1>[ \t]*(?=\r?\n|$)/i)
   if(match&&/<video\b[^>]*>[\s\S]*?<\/video>/i.test(match[0]))return {type:'articleVideo',raw:match[0]}
  }
 },
 parseMarkdown:t=>({type:'articleVideo',attrs:{raw:t.raw}}),
 renderMarkdown:n=>n.attrs.raw,
 addNodeView(){return ({node})=>player(node.attrs.raw)}
})
