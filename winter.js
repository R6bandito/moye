const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function winter(layer,bank,scroll){
 let step=4
 const ctx=bank.getContext('2d')
 const states=new WeakMap()
 let doc,state,w,h,frame,drag,lastPoint,particles=[],visible=false,dirty=true

 function resize(){
  w=bank.clientWidth
  h=bank.clientHeight
  if(!w||!h||!state)return
  const scale=Math.min(2,devicePixelRatio)
  // Keep the backing store stable throughout a sidebar transition.
  const pixels=Math.ceil(innerWidth*scale/256)*256
  const rows=Math.round(h*scale)
  if(bank.width!==pixels)bank.width=pixels
  if(bank.height!==rows)bank.height=rows
  ctx.setTransform(pixels/w,0,0,rows/h,0,0)
  // Store snow in relative columns so repeated resizing never erodes the ridges.
  state.depth??=Float32Array.from({length:Math.ceil(w/4)+1},(_,i)=>3+Math.sin(i*.1)+Math.random()*2)
  step=w/(state.depth.length-1)
  if(state.height!==h){
   for(let i=0;i<state.depth.length;i++)state.depth[i]=Math.min(state.depth[i],h*.56)
  }
  const ratio=w/(state.width||w)
  const shift=h-(state.height||h)
  for(const p of particles){p.x*=ratio;p.y+=shift}
  const b=state.ball
  if(b){
   b.r=Math.min(b.r,maxRadius())
   b.x=clamp(b.x*ratio,b.r,w-b.r)
   b.y=clamp(b.y+shift,b.r, floor(b))
  }
  state.width=w
  state.height=h
  dirty=true
  // ResizeObserver runs after animation callbacks and before paint.
  draw()
 }
 new ResizeObserver(resize).observe(bank)
 function open(next){
  if(drag&&bank.hasPointerCapture(drag.id))bank.releasePointerCapture(drag.id)
  drag=lastPoint=null
  particles=[]
  doc=next
  bank.hidden=!doc||layer.hidden
  if(bank.hidden)return
  if(!states.has(doc))states.set(doc,{ball:null})
  state=states.get(doc)
  resize()
 }
 function depth(x){
  const s=state.depth
  const t=clamp(x/step,0,s.length-1)
  const i=Math.floor(t)
  return s[i]+((s[i+1]??s[i])-s[i])*(t-i)
 }
 function deposit(x){
  const s=state.depth
  const mid=Math.round(x/step)
  for(let i=Math.max(0,mid-11);i<=Math.min(s.length-1,mid+11);i++){
   s[i]=Math.min(h*.56,s[i]+1.15*Math.exp(-((i-mid)**2)/33))
  }
  state.settle=24
  dirty=true
 }
 function settle(){
  const s=state.depth
  for(let i=1;i<s.length;i++){
   const diff=s[i]-s[i-1]
   if(Math.abs(diff)<2.2)continue
   const flow=(diff-Math.sign(diff)*2)*.3
   s[i]-=flow
   s[i-1]+=flow
  }
  state.settle--
  dirty=true
 }
 function sweep(x,y,r,collect=false){
  const s=state.depth
  let area=0
  for(let i=Math.max(0,Math.floor((x-r)/step));i<=Math.min(s.length-1,(x+r)/step);i++){
   const cut=Math.sqrt(Math.max(0,r*r-(i*step-x)**2))
   if(y-cut>=h)continue
   const amount=clamp(y+cut-h+s[i],0,Math.min(s[i],cut*2))
   s[i]-=amount
   area+=amount*step
  }
  if(!area)return
  for(let i=0;i<Math.min(7,area/15)&&particles.length<90;i++){
   particles.push({x,y:Math.min(y,h-depth(x)-3),vx:(Math.random()-.5)*160,vy:-35-Math.random()*105,life:.36+Math.random()*.35})
  }
  if(collect){
   const b=state.ball
   b.r=Math.min(maxRadius(),Math.sqrt(b.r*b.r+area*.68/Math.PI))
  }
  state.settle=30
  dirty=true
 }
 function maxRadius(){return Math.min(32,h*.17)}
 // Find the contact point across the lower arc of a rolling ball.
 function floor(b){
  let y=h-b.r-depth(b.x)
  for(let dx=-b.r;dx<=b.r;dx+=step){
   y=Math.min(y,h-depth(b.x+dx)-Math.sqrt(Math.max(0,b.r*b.r-dx*dx)))
  }
  return y
 }
 function roll(b,x){
  const dx=clamp(x,b.r,w-b.r)-b.x
  const n=Math.ceil(Math.abs(dx)/step)
  for(let i=0;i<n;i++){
   b.angle+=dx/n/b.r
   b.x+=dx/n
   sweep(b.x,h-.1,Math.min(14,b.r*.65),true)
  }
  b.y=floor(b)
 }
 // Spread the packed snow back into the same height field on impact.
 function flatten(b){
  const s=state.depth
  const radius=b.r*3.6
  const center=clamp(b.x,b.r,w-b.r)
  const start=Math.max(0,Math.floor((center-radius)/step))
  const end=Math.min(s.length-1,Math.ceil((center+radius)/step))
  for(let i=start;i<=end;i++){
   const u=(i*step-center)/radius
   const mound=Math.max(0,1-u*u)**2
   s[i]=Math.min(h*.56,s[i]+b.r*.78*mound*(.92+.08*Math.random()))
  }
  for(let i=0;i<24;i++){
   particles.push({x:center+(Math.random()-.5)*b.r,y:b.y+b.r*.55,vx:(Math.random()-.5)*260,vy:-25-Math.random()*95,life:.25+Math.random()*.25})
  }
  state.settle=32
  state.ball=null
  dirty=true
 }
 bank.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||drag)return
  const x=e.offsetX,y=e.offsetY
  if(state.ball&&Math.hypot(x-state.ball.x,y-state.ball.y)>state.ball.r+3)return
  if(!state.ball&&h-y>depth(x)+9)return
  const r=Math.min(7,maxRadius())
  state.ball??={x:clamp(x,r,w-r),y:h-depth(x)-r,r,vx:0,vy:0,angle:0}
  state.ball.falling=false

  e.preventDefault()
  state.ball.vx=state.ball.vy=0
  drag={id:e.pointerId,offset:state.ball.x-x,grip:y-state.ball.y,target:state.ball.x,y:state.ball.y,time:e.timeStamp}
  bank.setPointerCapture(e.pointerId)
  dirty=true
 }
 bank.onpointermove=e=>{
  if(!e.isPrimary)return
  const rect=bank.getBoundingClientRect()
  const x=e.clientX-rect.left,y=e.clientY-rect.top
  if(drag){
   if(e.pointerId!==drag.id)return
   drag.target=x+drag.offset
   drag.y=y-drag.grip
   drag.time=e.timeStamp
   dirty=true
  }else if(!e.buttons&&e.pointerType==='mouse'){
   const start=lastPoint||{x,y}
   const n=Math.max(1,Math.ceil(Math.hypot(x-start.x,y-start.y)/7))
   for(let i=1;i<=n;i++)sweep(start.x+(x-start.x)*i/n,start.y+(y-start.y)*i/n,22)
   lastPoint={x,y}
  }
 }
 bank.onpointerleave=()=>{lastPoint=null}
 bank.onpointerup=bank.onpointercancel=bank.onlostpointercapture=e=>{
  if(!drag||e.pointerId!==drag.id)return
  const b=state.ball
  if(b.y<floor(b)-1){
   b.falling=true
   b.vx=0
  }else if(e.timeStamp-drag.time>100||e.type==='pointercancel')b.vx=0
  drag=lastPoint=null
 }
 function physics(dt){
  if(state.settle>0)settle()
  const b=state.ball
  if(b&&drag){
   const follow=1-Math.exp(-48*dt)
   const move=(drag.target-b.x)*follow
   const targetY=clamp(drag.y,b.r*1.12+2,floor(b))
   b.y+=(targetY-b.y)*follow
   if(b.y<floor(b)-2){
    b.x=clamp(b.x+move,b.r,w-b.r)
    b.y=Math.min(b.y,floor(b))
    b.vx=0
   }else{
    b.vx=clamp(move/dt,-480,480)
    roll(b,b.x+move)
   }
   dirty=true
  }else if(b){
   if(!b.falling){
    b.vx*=Math.exp(-5*dt)
    const x=b.x+b.vx*dt
    roll(b,x)
    if(Math.abs(b.vx)<24||x<=b.r||x>=w-b.r){
     b.falling=true
     b.vy=0
    }
   }else{
    b.vy+=760*dt
    b.y+=b.vy*dt
    if(b.y>=floor(b))flatten(b)
   }
   dirty=true
  }
  for(const p of particles){
   p.x+=p.vx*dt
   p.vy+=345*dt
   p.y+=p.vy*dt
   p.life-=dt
   dirty=true
  }
  particles=particles.filter(p=>p.life>0)
 }
 function draw(){
  ctx.clearRect(0,0,w,h)
  const night=document.documentElement.classList.contains('night')
  const shade=ctx.createLinearGradient(0,h*.45,0,h)
  shade.addColorStop(0,night?'#ecf6ff':'#eef8ff')
  shade.addColorStop(1,night?'#8ca9c9':'#bbd7ed')
  ctx.beginPath()
  ctx.moveTo(0,h-state.depth[0])
  state.depth.forEach((d,i)=>ctx.lineTo(i*step,h-d))
  ctx.strokeStyle=night?'#d7e9ff':'#99bcdf'
  ctx.lineWidth=1.5
  ctx.stroke()
  ctx.lineTo(w,h)
  ctx.lineTo(0,h)
  ctx.fillStyle=shade
  ctx.fill()
  if(state.ball){
   const {x,y,r,angle}=state.ball
   ctx.save()
   ctx.translate(x,y)
   const light=ctx.createLinearGradient(0,-r,0,r)
   light.addColorStop(0,'#f7fcff')
   light.addColorStop(.68,'#d8e8fa')
   light.addColorStop(1,'#a2bdd7')
   ctx.fillStyle=light
   ctx.rotate(angle)
   ctx.beginPath()
   for(let i=0;i<=64;i++){
    const a=i*Math.PI/32
    const radius=r*(1+.063*Math.sin(3*a)+.049*Math.cos(5*a)+.03*Math.sin(11*a)+.018*Math.cos(19*a))
    ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius)
   }
   ctx.closePath()
   ctx.fill()
   ctx.clip()
   for(let i=0;i<55;i++){
    ctx.rotate(2.4)
    ctx.fillStyle=i%3?'#88aac23d':'#ffffffba'
    ctx.fillRect(r*Math.sqrt((i*17%55)/55),0,1+r*.045,1+r*.035)
   }
   ctx.restore()
  }
  for(const p of particles){
   ctx.fillStyle='rgba(179,210,241,'+Math.min(1,p.life*3)+')'
   ctx.fillRect(p.x,p.y,2,2)
  }
  dirty=false
 }
 function enable(enabled,density=1){
  cancelAnimationFrame(frame)
  layer.hidden=!enabled
  layer.replaceChildren()
  open(doc)
  if(!enabled)return
  const count=Math.min(100,Math.ceil(innerWidth/30*density))
  const flakes=Array.from({length:count},(_,i)=>{
   const el=document.createElement('span')
   const x=(i+Math.random())/count
   el.textContent=i%3?'•':'❄'
   el.style.fontSize=7+Math.random()*6+'px'
   el.style.opacity=Math.abs(x-.5)>.28?'0.57':'0.25'
   layer.append(el)
   return {el,x,y:Math.random(),speed:1/(12+Math.random()*12),phase:Math.random()*6.28}
  })
  let last=performance.now()
  function tick(now){
   frame=requestAnimationFrame(tick)
   if(now<=last)return
   const dt=Math.min(.04,(now-last)/1000)
   last=now
   const rect=bank.getBoundingClientRect()
   const bounds=scroll.getBoundingClientRect()
   const active=!bank.hidden&&w>0
   const inView=active&&rect.top<bounds.bottom&&rect.bottom>bounds.top
   for(const f of flakes){
    f.y+=dt*f.speed
    const x=f.x*innerWidth+Math.sin(f.phase+f.y*6.28)*24
    const y=f.y*(innerHeight+40)-20
    const dx=x-rect.left
    if(active&&dx>=0&&dx<w&&y>=Math.min(bounds.bottom,rect.bottom-depth(dx))){
     deposit(dx)
     f.y=0
    }else if(f.y>=1)f.y=0
   f.el.style.transform='translate3d('+x+'px,'+(f.y?y:-20)+'px,0) rotate('+f.y*180+'deg)'
   }
   if(active)physics(dt)
   if(inView&&(dirty||!visible))draw()
   visible=inView
  }
  frame=requestAnimationFrame(tick)
 }
 return {open,enable,repaint(){dirty=true}}
}
