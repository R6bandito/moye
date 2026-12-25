const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const p=await browser.newPage({viewport:{width:748,height:206},deviceScaleFactor:2})
 await p.setContent('<body style="margin:0"><canvas width="748" height="206"></canvas></body>')
 await p.evaluate(()=>{
  const ctx=document.querySelector('canvas').getContext('2d')
  ctx.fillStyle='#f7f9fb'
  ctx.fillRect(0,0,748,206)
  ctx.font='13px Consolas'
  ctx.textAlign='center'
  function point(i){
   return [48+41*i,92-66*Math.sin(i*Math.PI/4)]
  }
  for(let i=0;i<=16;i++){
   const [x,y]=point(i)
   ctx.fillStyle='#727985'
   if(i%2===0)ctx.fillText(i/8+' s',x,189)
   ctx.fillStyle='#e3e7ea'
   ctx.fillRect(x,18,1,148)
   ctx.fillStyle='#b8c7d2'
   ctx.fillRect(x,92,1,y-92)
  }
  ctx.fillRect(36,92,680,1)
  ctx.strokeStyle='#307789'
  ctx.lineWidth=2.5
  ctx.beginPath()
  for(let i=0;i<=800;i++)ctx.lineTo(...point(i/50))
  ctx.stroke()
  for(let i=0;i<=16;i++){
   ctx.beginPath()
   ctx.arc(...point(i),5,0,Math.PI*2)
   ctx.fillStyle='#c76a48'
   ctx.fill()
   ctx.strokeStyle='white'
   ctx.lineWidth=1.5
   ctx.stroke()
  }
 })
 await p.screenshot({path:'build/desktop/resources/app/chart.png'})
 }finally{await browser.close()}
})()
