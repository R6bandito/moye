require('./test-env.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  for(const file of ['build/desktop/resources/app/index.html','build/offline.html']){
   const p=await browser.newPage({viewport:{width:1320,height:844}})
   const errors=[]
   p.on('pageerror',error=>errors.push(error.message))
   p.setDefaultTimeout(4000)
   const scene=async name=>{
    await p.click('#snowToggle',{button:'right'})
    await p.locator('#popup').getByText(name,{exact:true}).click()
   }
   await p.goto(pathToFileURL(path.resolve(file)).href)
   assert(await p.isVisible('#summer'))
   assert(await p.isHidden('#snowbank'))
   await p.click('#themeToggle')
   await p.evaluate(async()=>{
    await document.fonts.ready
    const scroll=document.getElementById('scroll')
    scroll.scrollTop=scroll.scrollHeight
   })
   const canvas=p.locator('#summer')
   const bounds=await canvas.boundingBox()
   const x=bounds.x+bounds.width*.5
   const y=bounds.y+bounds.height-115
   const glow=()=>canvas.evaluate((canvas,{x,y})=>{
    const rect=canvas.getBoundingClientRect()
    const scale=canvas.width/rect.width
    const pixels=canvas.getContext('2d').getImageData((x-48-rect.left)*scale,(y-48-rect.top)*canvas.height/rect.height,
     96*scale,96*canvas.height/rect.height).data
    let bright=0
    for(let i=0;i<pixels.length;i+=4){
     if(pixels[i]>200&&pixels[i+1]>170&&pixels[i+3]>90)bright++
    }
    return bright
   },{x,y})
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.waitForTimeout(1000)
   const held=await glow()
   await p.mouse.up()
   await p.mouse.move(20,20)
   await p.waitForTimeout(1600)
   const released=await glow()
   assert(held>80&&released<held*.6,'Fireflies should gather and disperse')
   const clean=await canvas.evaluate(canvas=>{
    const w=canvas.width,h=canvas.height
    const pixels=canvas.getContext('2d').getImageData(w*.24,h*.06,w*.52,h*.5).data
    return !pixels.some((n,i)=>i%4===3&&n>0)
   })
   assert(clean,'Editor column should be clear')
   await p.click('#collapse')
   await p.waitForTimeout(360)
   assert((await canvas.boundingBox()).width>bounds.width+180)
   await scene('静夜初雪')
   assert(await p.isHidden('#summer'))
   assert(await p.isVisible('#snowbank'))
   await p.reload()
   assert(await p.isVisible('#snowbank'))
   await scene('盛夏晚风')
   await p.click('#newDoc')
   await p.waitForFunction(()=>document.activeElement?.matches('.tiptap'))
   await p.keyboard.insertText('晚风吹过草丛')
   await p.click('#raw')
   assert(await p.isHidden('#summer'))
   assert.equal((await p.inputValue('#source')).trim(),'晚风吹过草丛')
   await p.click('#raw')
   assert(await p.isVisible('#summer'))
   await p.click('#snowToggle')
   await p.reload()
   assert(await p.isHidden('#summer'))
   assert(await p.isHidden('#snow'))
   assert.deepEqual(errors,[])
   console.log(file,{held,released},'clear text, sidebar, season switching, preference persistence and clean Markdown passed')
   await p.close()
  }
 }finally{await browser.close()}
})()
