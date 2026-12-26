const tau=2*Math.PI
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const mix=(a,b,t)=>a+(b-a)*t
// Seeded positions keep blades and stems in place while the sidebar moves.
function noise(i){
 const n=Math.sin(i*243.73+11.32)*43758.545
 return n-Math.floor(n)
}

function fireflyGlow(color){
 const sprite=document.createElement('canvas')
 sprite.width=sprite.height=120
 const ctx=sprite.getContext('2d')
 const halo=ctx.createRadialGradient(60,60,0,60,60,60)
 halo.addColorStop(0,'#ffffdc')
 halo.addColorStop(.065,'#fffcbf')
 halo.addColorStop(.12,color+'ce')
 halo.addColorStop(.24,color+'58')
 halo.addColorStop(.5,color+'1b')
 halo.addColorStop(1,color+'00')
 ctx.fillStyle=halo
 ctx.fillRect(0,0,120,120)
 return sprite
}

function leaf(ctx,length,width){
 ctx.beginPath()
 ctx.moveTo(0,0)
 ctx.bezierCurveTo(width,-length*.21,width*.45,-length*.83,0,-length)
 ctx.bezierCurveTo(-width*.23,-length*.8,-width,-length*.34,0,0)
 ctx.fill()
}

// Paint the diffuse canopy once. Only the small shadow sprites drift.
function canopy(){
 const sprite=document.createElement('canvas')
 sprite.width=215
 sprite.height=400
 const ctx=sprite.getContext('2d')
 ctx.filter='blur(5px)'
 ctx.fillStyle='#53734d'
 ctx.strokeStyle='#55704b'
 ctx.lineWidth=3
 for(let i=0;i<6;i++){
  const y=i*60+12
  const span=68+noise(i)*93
  ctx.beginPath()
  ctx.moveTo(-8,y-26)
  ctx.quadraticCurveTo(span*.45,y-18,span,y+35)
  ctx.stroke()
  for(let j=1;j<8;j++){
   ctx.save()
   ctx.translate(span*j/8,y-22+57*(j/8)**1.6)
   ctx.rotate((j%2?.8:2.7)+noise(i*19+j)*.45)
   leaf(ctx,23+noise(j*8+i)*38,10+noise(i+j)*14)
   ctx.restore()
  }
 }
 return sprite
}

function butterfly(ctx,x,y,t,rest){
 ctx.save()
 ctx.translate(x,y)
 ctx.rotate(.18*Math.sin(t*3)-.22)
 const flap=rest ? .52+.12*Math.sin(t*4) : .6+.38*Math.sin(23*t)
 for(const side of [-1,1]){
  ctx.save()
  ctx.scale(side*flap,1)
  ctx.fillStyle='#fffef0'
  ctx.strokeStyle='#91a573'
  ctx.lineWidth=.75
  ctx.beginPath()
  ctx.moveTo(0,1)
  ctx.bezierCurveTo(5,-7,13,-12,16,-10)
  ctx.bezierCurveTo(18,-7,15,0,10,2)
  ctx.bezierCurveTo(15,8,7,15,1,6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle='#abc28b'
  ctx.beginPath()
  ctx.ellipse(12,-5,2,1,-.65,0,tau)
  ctx.fill()
  ctx.restore()
 }
 ctx.fillStyle='#818967'
 ctx.beginPath()
 ctx.ellipse(0,1,1.1,5,0,0,tau)
 ctx.fill()
 ctx.restore()
}

export function summer(canvas,scroll,page){
 const ctx=canvas.getContext('2d')
 const glows=[fireflyGlow('#ffcc42'),fireflyGlow('#e5fc72')]
 const shade=canopy()
 const pointer={x:-1000,y:-1000,velocity:0,time:0,id:null}
 let width=0,height=0,ground=0,margin=0,bank=0,time=0,frame=0,last=0
 let count=0,flies=[],blades=[],night=false,wind=0,perch
 function layout(){
  const host=scroll.getBoundingClientRect()
  const paper=page.getBoundingClientRect()
  const w=scroll.clientWidth,h=scroll.clientHeight
  const scale=Math.min(2,devicePixelRatio)
  const pixels=Math.ceil(innerWidth*scale/256)*256
  const rows=Math.round(h*scale)
  if(!w||!h||page.hidden)return false
  if(canvas.width!==pixels)canvas.width=pixels
  if(canvas.height!==rows)canvas.height=rows
  if(width!==w||height!==h){
   for(const f of flies){
    if(!f.ready)continue
    f.x*=w/width
    f.y*=h/height
   }
   width=w
   height=h
   canvas.style.width=w+'px'
   canvas.style.height=h+'px'
  }
  canvas.style.transform='translate3d('+host.left+'px,'+host.top+'px,0)'
  ctx.setTransform(pixels/w,0,0,rows/h,0,0)
  margin=Math.max(0,paper.left-host.left)
  bank=Math.min(innerHeight*.26,230)
  ground=Math.max(h,paper.bottom-host.top-12)
  return true
 }
 function seed(){
  const n=Math.round(clamp(innerWidth/55,16,35)*count)
  flies=Array.from({length:n},(_,i)=>({
   u:(i+.25+noise(i)*.5)/n,v:noise(i+12),phase:noise(i+38)*tau,
   size:.56+.55*noise(i+99),side:i%4===0?(i%8===0?-1:1):0,
   x:0,y:0,vx:0,vy:0,ready:false,caught:false
  }))
  blades=Array.from({length:Math.ceil(innerWidth/2.35)},(_,i)=>({
   u:noise(i),height:noise(i+615),lean:noise(i+308)*2-1,
   phase:noise(i+91)*tau,bend:0,speed:0,tipX:0,tipY:0
  }))
  const stems=blades.filter(b=>b.height>.74)
  const nearest=u=>stems.reduce((best,b)=>Math.abs(u-b.u)<Math.abs(u-best.u)?b:best)
  perch=nearest(.72)
  for(const f of flies)f.perch=nearest(f.u)
 }
 function nearPointer(x,y){
  return Math.hypot(x-pointer.x,y-pointer.y)
 }
 function move(event){
  if(!frame||event.pointerType==='touch'||pointer.id!==null&&event.pointerId!==pointer.id)return
  const rect=scroll.getBoundingClientRect()
  const x=event.clientX-rect.left,y=event.clientY-rect.top
  const elapsed=event.timeStamp-pointer.time
  const speed=nearPointer(x,y)/Math.max(8,elapsed)
  pointer.velocity=elapsed>160?0:clamp((x-pointer.x)/Math.max(8,elapsed),-2.5,2.5)
  pointer.x=x
  pointer.y=y
  pointer.time=event.timeStamp
  if(!night||pointer.id!==null||elapsed>160||speed<.62)return
  for(const f of flies){
   const dist=nearPointer(f.x,f.y)
   if(dist>=130)continue
   const kick=(130-dist)*Math.min(speed,2.4)/Math.max(1,dist)
   f.vx=clamp(f.vx+(f.x-x)*kick,-285,285)
   f.vy=clamp(f.vy+(f.y-y)*kick,-240,240)
  }
 }
 function release(event){
  if(pointer.id===null||event?.pointerId!==undefined&&event.pointerId!==pointer.id)return
  const id=pointer.id
  pointer.id=null
  if(scroll.hasPointerCapture(id))scroll.releasePointerCapture(id)
  for(const f of flies){
   if(!f.caught)continue
   f.caught=false
   const angle=f.u*tau+f.phase
   f.vx+=Math.cos(angle)*90
   f.vy+=Math.sin(angle)*72
  }
 }
 function reset(){
  release()
  pointer.x=pointer.y=-1000
  pointer.velocity=0
 }
 function gather(event){
  if(!frame||!night||event.button!==0||!event.isPrimary||event.pointerType==='touch')return
  if(event.target!==page&&event.target!==scroll)return
  move(event)
  const {x,y}=pointer
  if(x<0||x>=width||y<0||y>=height||y<ground-bank&&x>margin&&x<width-margin)return
  event.preventDefault()
  pointer.id=event.pointerId
  scroll.setPointerCapture(pointer.id)
  const nearby=flies.filter(f=>f.ready&&f.y<height+32).sort((a,b)=>nearPointer(a.x,a.y)-nearPointer(b.x,b.y))
  for(const f of nearby.slice(0,Math.min(10,Math.ceil(flies.length*.42)))){
   if(nearPointer(f.x,f.y)<Math.max(340,width*.35))f.caught=true
  }
 }
 function meadow(dt){
  if(ground-height>bank*.55)return
  const size=bank/220
  const haze=ctx.createLinearGradient(0,ground-105*size,0,ground)
  haze.addColorStop(0,night?'#30452f00':'#afcd7500')
  haze.addColorStop(1,night?'#203e32ac':'#adc96954')
  ctx.fillStyle=haze
  ctx.fillRect(0,ground-105*size,width,105*size)
  const palette=night?['#335244','#456654','#28493c','#55754d','#1c352d','#314e38']:['#c6db9a','#adc887','#91b975','#89b26b','#679967','#7eac64']
  for(let i=0;i<blades.length;i++){
   const b=blades[i]
   const x=b.u*width
   const layer=i/blades.length
   const hill=.75+.23*Math.cos(b.u*13)+.16*Math.sin(b.u*34)
   const len=(16+68*b.height*b.height)*size*hill*(1-layer*.58)
   const distance=nearPointer(x,ground-len*.72)
   const push=Math.max(0,1-distance/88)*(clamp((x-pointer.x)/36,-1,1)+pointer.velocity*.65)
   b.speed+=((push-b.bend)*135-b.speed*16)*dt
   b.bend+=b.speed*dt
   const sway=.16*Math.sin(time*1.7-x*.017)+.07*Math.cos(time*3.2-b.phase)+wind
   const bend=clamp(b.lean*.46+sway+b.bend*.78,-1.05,1.05)
   const top=ground-len*Math.cos(bend)
   const end=x+len*Math.sin(bend)
   b.tipX=end
   b.tipY=top
   const girth=(1.1+b.height*1.8)*size
   ctx.fillStyle=palette[Math.floor(layer*3)*2+i%2]
   ctx.beginPath()
   ctx.moveTo(x-girth,ground+1)
   ctx.quadraticCurveTo(x-girth+len*b.lean*.1,top+len*.35,end,top)
   ctx.quadraticCurveTo(x+girth+len*b.lean*.13,top+len*.47,x+girth,ground+1)
   ctx.fill()
   if(i%17===2&&len>25){
    ctx.fillStyle=night?'#98a869':'#c2b966'
    for(let j=0;j<5;j++){
     ctx.beginPath()
     ctx.ellipse(end+Math.sin(bend)*j*3+(j%2?1:-1),top-Math.cos(bend)*j*3,1.1,2.6,bend+(j%2 ? .4 : -.4),0,tau)
     ctx.fill()
    }
   }
  }
 }
 function daylight(){
  const amount=clamp(margin/135,.24,1)
  for(const side of [-1,1]){
   ctx.save()
   ctx.translate(side===-1?0:width,Math.sin(time*.34)*12-60)
   ctx.scale(-side*amount,1)
   ctx.rotate(Math.sin(time*.43+side)*.052)
   ctx.globalAlpha=.068
   ctx.drawImage(shade,-26,0)
   ctx.restore()
  }
  for(let i=0;i<Math.round(count*3);i++){
   const progress=(time*(.038+i*.002)+i*.37)%1
   const x=margin*(.43+.27*Math.sin(10*progress+i))
   ctx.save()
   ctx.translate(i%2?x:width-x,(height+80)*progress-30)
   ctx.rotate(progress*9+i)
   ctx.scale(.35+.65*Math.abs(Math.cos(time*1.3+i)),1)
   ctx.fillStyle='rgba(111,157,64,.46)'
   leaf(ctx,13+i,6)
   ctx.restore()
  }
  const cycle=time%26
  if(cycle<15&&ground-height<bank*.55){
   const reach=clamp(Math.max(6-cycle,cycle-10)/3,0,1)
   const rest=reach===0
   const x=perch.tipX+Math.sin((cycle-8)*.55)*width*.21*reach
   const y=perch.tipY-7-bank*reach*(.42+.09*Math.sin(cycle*2.4))
   ctx.globalAlpha=clamp(15-cycle,0,1)
   butterfly(ctx,x,y,cycle,rest)
   ctx.globalAlpha=1
  }
 }
 function fireflies(dt){
  const meadowVisible=ground-height<bank
  for(const f of flies){
   const a=f.phase+time*(.43+.21*f.size)
   const radius=f.size*(18+5*Math.sin(a))
   let x=width*f.u+Math.cos(a)*35+wind*66
   let y=ground-bank*(.18+f.v*.56)+Math.sin(a*1.43)*18+Math.cos(a*2.1)*8
   if(f.side){
    const inset=margin*(.45+.25*Math.sin(a))
    x=f.side<0?inset:width-inset
    y=height*(.1+.79*f.v)+Math.cos(a*.93)*24
   }else{
    const rest=ground-height<bank*.55?clamp((Math.cos(a*.74)-.83)*7,0,1):0
    x=mix(x,f.perch.tipX,rest)
    y=mix(y,f.perch.tipY-3,rest)
    if(!meadowVisible&&!f.caught){f.ready=false;continue}
   }
   if(!f.ready){
    f.x=x
    f.y=y
    f.vx=f.vy=0
    f.ready=true
   }
   const dist=nearPointer(f.x,f.y)
   if(f.caught){
    const angle=f.phase+time*(.8+f.v)
    const orbit=10+f.v*29
    x=pointer.x+Math.cos(angle)*orbit
    y=pointer.y+Math.sin(angle)*orbit*.78
   }else if(dist<135&&pointer.id===null&&pointer.x>0&&pointer.x<width){
    const curiosity=(1-dist/135)*.57
    x=mix(x,pointer.x+Math.cos(a)*32,curiosity)
    y=mix(y,pointer.y+Math.sin(a)*28,curiosity)
   }
   // The editor column is off limits even when dragging across a line of text.
   if(y<ground-bank+24){
    const inset=Math.min(15,margin*.35)
    x=x<width/2?clamp(x,inset,margin-inset):clamp(x,width-margin+inset,width-inset)
   }
   const pull=f.caught?67:5
   const drag=f.caught?14:3.1
   f.vx+=((x-f.x)*pull-f.vx*drag)*dt
   f.vy+=((y-f.y)*pull-f.vy*drag)*dt
   f.x=clamp(f.x+f.vx*dt,6,width-6)
   f.y=clamp(f.y+f.vy*dt,8,height+radius)
   const pulse=(1+Math.sin(time*(1.77+f.v)+f.phase*3))*.5
   const intensity=mix(f.caught ? .58 : .17,1,pulse*pulse)
   const r=radius*(.78+pulse*.47)*(f.caught?1.12:1)
   const clearance=Math.max(margin-f.x,f.x-(width-margin),f.y-(ground-bank+14))
   ctx.globalAlpha=intensity*clamp(clearance/Math.min(20,margin*.5),0,1)
   ctx.drawImage(glows[f.v<.26?1:0],f.x-r,f.y-r,2*r,2*r)
   if(f.size>.8){
    ctx.fillStyle='rgba(253,241,164,.4)'
    ctx.beginPath()
    const wing=.85+.5*Math.sin(time*31+f.phase)
    ctx.ellipse(f.x-1.6,f.y-2.3,wing,2.2,-.68,0,tau)
    ctx.ellipse(f.x+1.6,f.y-2.3,wing,2.2,.68,0,tau)
    ctx.fill()
   }
   ctx.fillStyle='#fffed2'
   ctx.beginPath()
   ctx.ellipse(f.x,f.y,1.15*f.size,1.75*f.size,Math.sin(a),0,tau)
   ctx.fill()
  }
  ctx.globalAlpha=1
 }
 function tick(now){
  frame=requestAnimationFrame(tick)
  const dt=Math.min(.04,Math.max(0,(now-last)/1000))
  last=now
  if(!layout())return
  time+=dt
  wind=.13*Math.sin(time*.68)+.065*Math.cos(time*1.15)
  pointer.velocity*=Math.exp(-dt*7)
  const dark=document.documentElement.classList.contains('night')
  if(night!==dark){
   reset()
   night=dark
   for(const f of flies)f.ready=false
  }
  ctx.clearRect(0,0,width,height)
  ctx.save()
  // Draw in the margins and the editor's existing end padding only.
  ctx.beginPath()
  ctx.rect(0,0,width,height)
  ctx.rect(margin,0,width-2*margin,clamp(ground-bank+14,0,height))
  ctx.clip('evenodd')
  meadow(dt)
  if(!night)daylight()
  if(night)fireflies(dt)
  ctx.restore()
 }
 function start(density){
  reset()
  canvas.hidden=false
  if(count!==density||!blades.length){
   count=density
   seed()
  }
  if(frame)return
  last=performance.now()
  tick(last)
 }
 function stop(){
  reset()
  cancelAnimationFrame(frame)
  frame=0
  canvas.hidden=true
 }
 scroll.addEventListener('pointermove',move,{passive:true})
 scroll.addEventListener('pointerdown',gather)
 scroll.addEventListener('pointerleave',()=>{if(pointer.id===null)reset()})
 for(const event of ['pointerup','pointercancel','lostpointercapture'])scroll.addEventListener(event,release)
 window.addEventListener('blur',reset)
 return {start,stop}
}
