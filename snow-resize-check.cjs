require('./test-env.cjs')
const {chromium}=require('playwright'), assert=require('node:assert')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 for(const file of ['build/offline.html','build/desktop/resources/app/index.html']){
 const p=await browser.newPage({viewport:{width:1500,height:880}})
 p.setDefaultTimeout(2800)
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(require('url').pathToFileURL(require('path').resolve(file)).href)
 await p.click('#snowToggle',{button:'right'})
 await p.getByText('静夜初雪',{exact:true}).click()
 await p.evaluate(async()=>{
  await document.fonts.ready
  const s=document.querySelector('#scroll')
  s.scrollTop=s.scrollHeight
  const c=document.querySelector('#snowbank')
  window.samples=[]
  new ResizeObserver(()=>{
   const ctx=c.getContext('2d')
   const strip=ctx.getImageData(0,c.height-4,c.width,4).data
   samples.push([c.clientWidth,strip.some((v,i)=>i%4===3&&v>100)])
  }).observe(c)
 })
 await p.waitForTimeout(170)
 await p.click('#collapse')
 await p.waitForTimeout(350)
 await p.click('#expand')
 await p.waitForTimeout(350)
 const grip=await p.locator('#sideGrip').boundingBox()
 await p.mouse.move(grip.x+5,160)
 await p.mouse.down()
 await p.mouse.move(grip.x+145,160,{steps:14})
 await p.mouse.up()
 const samples=await p.evaluate(()=>samples)
 console.log(file,samples.length,'resize frames, blank',samples.filter(a=>!a[1]).length)
 assert(samples.length>12&&samples.every(a=>a[1]))
 await p.close()
 }
 }finally{await browser.close()}
})()
