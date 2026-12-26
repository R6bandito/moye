const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function winter(layer,bank,scroll){
 let step=4
 const page=document.getElementById('page')
 const pointer={x:-500,y:-500}
 window.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||layer.hidden)return
  pointer.x=event.clientX
  pointer.y=event.clientY
 },{passive:true})
 document.documentElement.addEventListener('pointerleave',()=>{pointer.x=pointer.y=-500})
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
   b.y=clamp(b.y+shift,b.r,floor(b))
   if(drag){
    drag.target=clamp(drag.target*ratio,b.r,w-b.r)
    drag.y+=shift
    drag.pointerY+=shift
    if(drag.groundY!==null)drag.groundY+=shift
   }
  }
  state.width=w
  state.height=h
  dirty=true
  // ResizeObserver runs after animation callbacks and before paint.
  draw()
 }
 new ResizeObserver(resize).observe(bank)
 function open(next){
  if(drag){
   // Changing tabs releases a held ball without carrying a fling to the new tab.
   state.ball.falling=true
   state.ball.vx=state.ball.vy=0
   if(bank.hasPointerCapture(drag.id))bank.releasePointerCapture(drag.id)
  }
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
  const capacity=collect?Math.max(0,Math.PI*(maxRadius()**2-state.ball.r**2)/.68):Infinity
  if(!capacity)return
  for(let i=Math.max(0,Math.floor((x-r)/step));i<=Math.min(s.length-1,(x+r)/step);i++){
   const cut=Math.sqrt(Math.max(0,r*r-(i*step-x)**2))
   if(y-cut>=h)continue
   const amount=clamp(y+cut-h+s[i],0,Math.min(s[i],cut*2,Math.max(0,capacity-area)/step))
   s[i]-=amount
   area+=amount*step
  }
  if(!area)return
  const spray=collect?Math.min(2,area/32):Math.min(7,area/15)
  for(let i=0;i<Math.floor(spray+Math.random())&&particles.length<90;i++){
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
  // Sample at a fixed spacing along the rolling path, even on fast drags.
  const n=Math.ceil(Math.abs(dx)/Math.min(step,3))
  for(let i=0;i<n;i++){
   b.angle+=dx/n/b.r
   b.x+=dx/n
   const reach=Math.min(12,b.r*.55)
   sweep(b.x,h-depth(b.x)+.5,reach,true)
   b.x=clamp(b.x,b.r,w-b.r)
  }
  b.y=floor(b)
 }
 // Compression gets faster and the resulting drift broader on a hard landing.
 function land(b){
  const impact=clamp(Math.hypot(b.vy,b.vx*.5)/530,0,1)
  b.squash={elapsed:0,duration:.22-.125*impact,impact}
  const count=Math.round(impact*(8+b.r*.8))
  for(let i=0;i<count&&particles.length<100;i++){
   const side=Math.random()*2-1
   particles.push({x:b.x+side*b.r*.85,y:b.y+b.r*.65,
    vx:b.vx*.23+side*(40+155*impact),vy:-(30+Math.random()*120)*impact,
    life:.18+Math.random()*.28})
  }
 }
 function flatten(b,fraction){
  const s=state.depth
  const radius=b.r*(2.7+b.squash.impact*1.4)
  const center=clamp(b.x+b.vx*.035,b.r,w-b.r)
  const start=Math.max(0,Math.floor((center-radius)/step))
  const end=Math.min(s.length-1,Math.ceil((center+radius)/step))
  const height=.83*Math.PI*b.r*b.r/(radius*16/15)
  for(let i=start;i<=end;i++){
   const u=(i*step-center)/radius
   const mound=Math.max(0,1-u*u)**2
   s[i]=Math.min(h*.56,s[i]+fraction*height*mound*(.98+.02*Math.sin(i*7)))
  }
  state.settle=32
  if(b.squash.elapsed>=b.squash.duration)state.ball=null
  dirty=true
 }
 bank.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||drag)return
  const x=e.offsetX,y=e.offsetY
  if(state.ball?.squash)return
  if(state.ball&&Math.hypot(x-state.ball.x,y-state.ball.y)>state.ball.r+3)return
  // Hovering over the snow has already swept the pixels under the cursor.
  if(!state.ball&&h-y>depth(x)+7)return
  const r=Math.min(7,maxRadius())
  state.ball??={x:clamp(x,r,w-r),y:h-depth(x)-r,r,angle:0}
  const b=state.ball
  b.falling=false
  b.vx=b.vy=0
  e.preventDefault()
  drag={
   id:e.pointerId,offset:b.x-x,grip:y-b.y,target:b.x,y:b.y,
   pointerY:y,groundY:b.y>=floor(b)-2?y:null,time:e.timeStamp,vx:0,vy:0
  }
  bank.setPointerCapture(e.pointerId)
  dirty=true
 }
 bank.onpointermove=e=>{
  if(!e.isPrimary)return
  const rect=bank.getBoundingClientRect()
  const x=e.clientX-rect.left,y=e.clientY-rect.top
  if(drag){
   if(e.pointerId!==drag.id)return
   const b=state.ball
   const target=clamp(x+drag.offset,b.r,w-b.r)
   // Keep the original grip while airborne. On the ground, lift from the
   // current contact point as the ball grows, rather than its initial radius.
   if(drag.groundY!==null)drag.groundY=Math.max(drag.groundY,y)
   if(drag.groundY!==null&&y<drag.groundY-3){
    drag.grip=drag.groundY-b.y
    drag.groundY=null
   }
   if(drag.groundY===null&&y-drag.grip>=floor(b)&&b.y>=floor(b)-1)drag.groundY=y
   const nextY=drag.groundY===null?clamp(y-drag.grip,b.r+1,h-b.r):h-b.r
   const elapsed=Math.max(.001,(e.timeStamp-drag.time)/1000)
   const weight=1-Math.exp(-elapsed/.042)
   drag.vx+=((target-drag.target)/elapsed-drag.vx)*weight
   drag.vy+=((y-drag.pointerY)/elapsed-drag.vy)*weight
   drag.pointerY=y
   drag.target=target
   drag.y=nextY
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
  // Pointer-up can arrive between display frames. Finish the final movement
  // before calculating release velocity, including a short flick.
  moveHeld(b,1)
  const age=Math.max(0,e.timeStamp-drag.time)
  const carry=e.type==='pointerup'?Math.exp(-Math.max(0,age-16)/34):0
  const weight=1/(1+b.r*.009)
  b.vx=clamp(drag.vx*carry,-880,880)*weight
  b.vy=clamp(drag.vy*carry,-420,650)*weight
  b.falling=b.y<floor(b)-2||b.vy<-100
  if(!b.falling)b.vy=0
  drag=lastPoint=null
  dirty=true
 }
 function moveHeld(b,follow){
  const x=b.x+(drag.target-b.x)*follow
  const ground=floor(b)
  const target=drag.groundY===null?clamp(drag.y,b.r+1,ground):ground
  b.y+=(target-b.y)*follow
  if(drag.groundY===null&&b.y<ground-2){
   b.x=clamp(x,b.r,w-b.r)
   b.y=Math.min(b.y,floor(b))
  }else roll(b,x)
 }
 function advanceBall(b,dt){
  dirty=true
  if(b.squash){
   const hit=b.squash
   const amount=Math.min(dt,hit.duration-hit.elapsed)
   hit.elapsed+=amount
   flatten(b,amount/hit.duration)
   return
  }
  if(drag){
   moveHeld(b,1-Math.exp(-dt*58/(1+b.r*.012)))
   return
  }
  if(b.falling){
   b.vy+=1200*dt
   b.vx*=Math.exp(-.36*dt)
   b.x+=b.vx*dt
   b.y+=b.vy*dt
   if(b.x<b.r||b.x>w-b.r){
    b.x=clamp(b.x,b.r,w-b.r)
    b.vx*=-.26
   }
   if(b.y<b.r){
    b.y=b.r
    b.vy=Math.max(0,b.vy)
   }
   const ground=floor(b)
   if(b.y>=ground&&b.vy>=0){
    b.y=ground
    land(b)
   }
   return
  }
  // Rolling resistance on loose snow and a small downhill acceleration.
  const slope=(depth(b.x-b.r)-depth(b.x+b.r))/(2*b.r)
  b.vx+=clamp(slope,-.5,.5)*620*dt
  const resistance=145+depth(b.x)*5
  const speed=Math.max(0,Math.abs(b.vx)*Math.exp(-3.8*dt)-resistance*dt)
  b.vx=Math.sign(b.vx)*speed
  const radius=b.r
  roll(b,b.x+b.vx*dt)
  b.vx*=(radius/b.r)**2
  if(b.x<=b.r||b.x>=w-b.r)b.vx*=-.17
  if(Math.abs(b.vx)<12)land(b)
 }
 function physics(dt){
  if(state.settle>0){
   state.relax=(state.relax||0)+dt
   while(state.relax>=1/60&&state.settle>0){
    settle()
    state.relax-=1/60
   }
  }
  // Bound the collision step even if a display frame takes 40 ms.
  const count=Math.ceil(dt*150)
  for(let i=0;i<count&&state.ball;i++)advanceBall(state.ball,dt/count)
  for(const p of particles){
   p.x+=p.vx*dt
   p.vy+=345*dt
   p.y+=p.vy*dt
   p.life-=dt
   dirty=true
  }
  particles=particles.filter(p=>p.life>0)
 }
 function drawBall(b){
  const {x,y,r,angle,squash}=b
  const t=squash?squash.elapsed/squash.duration:0
  const contact=clamp(1-(floor(b)-y)/(r*3),0,1)
  const compression=t*(2-t)
  ctx.save()
  ctx.translate(x,h-depth(x)-1)
  ctx.scale(1.35*r,.26*r)
  ctx.globalAlpha=(.16+.4*contact)*(1-t)
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1)
  shadow.addColorStop(0,'#3b618c')
  shadow.addColorStop(1,'#3b618c00')
  ctx.fillStyle=shadow
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()

  ctx.save()
  ctx.translate(x+b.vx*.035*t,y+r*(.03*contact+.85*compression))
  ctx.scale(1+.018*contact+compression*.9,1-.03*contact-compression*.88)
  ctx.globalAlpha=1-t*t
  // Keep the lighting fixed in world space while the grain rotates.
  const light=ctx.createRadialGradient(-.35*r,-.42*r,.08*r,-.16*r,-.25*r,r*1.34)
  light.addColorStop(0,'#ffffff')
  light.addColorStop(.49,'#eef6ff')
  light.addColorStop(.78,'#d1e4f6')
  light.addColorStop(1,'#98b5d3')
  ctx.rotate(angle)
  ctx.beginPath()
  for(let i=0;i<=80;i++){
   const a=i*Math.PI/40
   const radius=r*(1+.018*Math.sin(3*a)+.012*Math.cos(5*a)+.008*Math.sin(11*a)+.005*Math.cos(17*a))
   ctx.lineTo(Math.cos(a)*radius,Math.sin(a)*radius)
  }
  ctx.closePath()
  ctx.clip()
  ctx.rotate(-angle)
  ctx.fillStyle=light
  ctx.fillRect(-r*1.1,-r*1.1,r*2.2,r*2.2)
  ctx.rotate(angle)
  for(let i=1;i<=96;i++){
   const a=i*2.39996
   const offset=r*Math.sqrt(i/96)
   const size=(.3+(i*23%11)/17)*Math.min(1,r/15)
   ctx.fillStyle=i%3?'#ffffffa6':'#759eb64a'
   ctx.beginPath()
   ctx.arc(Math.cos(a)*offset,Math.sin(a)*offset,size,0,Math.PI*2)
   ctx.fill()
  }
  ctx.restore()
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
  ctx.save()
  ctx.lineJoin='round'
  ctx.strokeStyle=night?'#d9ecff':'#99bcdf'
  ctx.lineWidth=1.6
  ctx.stroke()
  ctx.restore()
  ctx.lineTo(w,h)
  ctx.lineTo(0,h)
  ctx.fillStyle=shade
  ctx.fill()
  ctx.save()
  ctx.clip()
  // A thin, broken line follows the crest; shading stays fixed as snow settles.
  ctx.beginPath()
  state.depth.forEach((d,i)=>ctx.lineTo(i*step,h-d+1.5+Math.sin(i*.44)*.7))
  ctx.strokeStyle=night?'#f8fcff88':'#ffffffaa'
  ctx.lineWidth=2.6
  ctx.stroke()
  for(let i=2;i<state.depth.length;i+=3){
   const d=state.depth[i]
   if(d<5)continue
   ctx.fillStyle=i%2?'#ffffff96':'#5987ac40'
   ctx.fillRect(i*step,h-d+3+(i*17%19)/19*(d-3),1.4,1)
  }
  ctx.restore()
  if(state.ball)drawBall(state.ball)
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
   const distance=Math.random()
   el.style.fontSize=(6+distance*8)+'px'
   if(distance>.82)el.style.filter='blur(.55px)'
   layer.append(el)
   return {el,x,y:(i*.61803399+Math.random()*.025)%1,speed:.037+distance*.041,phase:Math.random()*6.28,distance,offset:0,lift:0,alpha:0}
  })
  let last=performance.now(),wind=0
  function tick(now){
   frame=requestAnimationFrame(tick)
   if(now<=last)return
   const dt=Math.min(.04,(now-last)/1000)
   last=now
   const rect=bank.getBoundingClientRect()
   const bounds=scroll.getBoundingClientRect()
   const text=page.hidden?bounds:page.getBoundingClientRect()
   wind+=dt
   const breeze=32*Math.sin(wind*.19)+13*Math.sin(wind*.37)
   const ease=1-Math.exp(-dt*6)
   const active=!bank.hidden&&w>0
   const inView=active&&rect.top<bounds.bottom&&rect.bottom>bounds.top
   for(const f of flakes){
    f.y+=dt*f.speed
    const drift=breeze*(.5+f.distance)+Math.sin(f.phase+wind*.54)*(10+f.distance*13)
    const baseX=f.x*innerWidth+drift
    const baseY=f.y*(innerHeight+40)-20
    const rx=baseX-pointer.x,ry=baseY-pointer.y
    const force=Math.max(0,1-(rx*rx+ry*ry)/9500)*(.24+f.distance*.36)
    f.offset+=(force*rx-f.offset)*ease
    f.lift+=(force*ry-f.lift)*ease
    const x=baseX+f.offset,y=baseY+f.lift
    const edge=clamp(Math.max(text.left-x,x-text.right)/86,0,1)
    const alpha=Math.round((.45+f.distance*.55)*(.19+edge*.43)*30)/30
    if(f.alpha!==alpha){
     f.el.style.opacity=alpha
     f.alpha=alpha
    }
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
