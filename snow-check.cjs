require('./test-env.cjs')
const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
const b=await chromium.launch({channel:'msedge'})
try{
for(const file of ['build/offline.html','build/desktop/resources/app/index.html']){
 const p=await b.newPage({viewport:{width:1300,height:880}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(2800)
 await p.goto(require('url').pathToFileURL(require('path').resolve(file)).href)
 await p.evaluate(()=>document.fonts.ready)
 await p.click('#snowToggle',{button:'right'})
 await p.getByText('静夜初雪',{exact:true}).click()
 await p.click('#themeToggle')
 await p.evaluate(()=>{const s=document.querySelector('#scroll');s.scrollTop=s.scrollHeight})
 await p.waitForTimeout(250)
 const rect=await p.locator('#snowbank').boundingBox()
 const bottom=rect.y+rect.height
 const measure=(l=0,r=1,margin=13)=>p.evaluate(([l,r,margin])=>{
  const c=document.querySelector('#snowbank')
  const {width:w,height:h}=c
  const d=c.getContext('2d').getImageData(0,0,w,h).data
  let total=0,top=h,left=w,right=0
  for(let x=Math.floor(w*l);x<w*r;x++)for(let y=0;y<h;y++){
   if(d[4*(w*y+x)+3]<160)continue
   if(y<h-margin){left=Math.min(left,x);right=Math.max(right,x)}
   top=Math.min(y,top);total++
  }
  return {total,height:h-top,mid:(left+right)/2}
 },[l,r,margin])
 const a=await measure()
 const before=await measure(.1,.25)
 await p.waitForTimeout(2500)
 const snow=await measure()
 console.log(file,rect,a,snow)
 assert(snow.total>a.total)
 const at=x=>rect.x+x*rect.width
 await p.mouse.move(at(.05),bottom-6)
 await p.mouse.move(at(.33),bottom-6,{steps:12})
 const cleared=await measure(.1,.25)
 console.log('cleared',cleared)
 assert(cleared.total<before.total*.55)
 await p.mouse.move(at(.4),bottom-3)
 await p.mouse.down()
 await p.mouse.move(at(.68),bottom-3,{steps:12})
 await p.waitForTimeout(90)
 const rolled=await measure()
 await p.mouse.up()
 await p.waitForTimeout(900)
 const coast=await measure()
 console.log('roll',rolled,coast)
 assert(rolled.height>18 && coast.height<rolled.height*.7)
 await p.mouse.move(at(.75),bottom-3)
 await p.mouse.down()
 await p.mouse.move(at(.84),bottom-3,{steps:6})
 await p.mouse.move(at(.84),bottom-125)
 await p.waitForTimeout(170)
 const lifted=await measure()
 assert(lifted.height>106)
 await p.mouse.move(at(.14),bottom-125,{steps:6})
 await p.waitForTimeout(500)
 assert((await measure()).height>100)
 // A sideways throw keeps moving after release. Ignore snow near the surface.
 await p.mouse.move(at(.27),bottom-125,{steps:4})
 await p.mouse.up()
 await p.waitForTimeout(165)
 const flight=await measure(0,1,55)
 assert(flight.height>65&&flight.mid/await p.locator('#snowbank').evaluate(c=>c.width)>.29)
 await p.waitForTimeout(800);assert((await measure()).height<28);await p.setViewportSize({width:1050,height:655})
 await p.waitForTimeout(160)
 assert(await p.evaluate(()=>document.querySelector('.tiptap').getBoundingClientRect().bottom<=document.querySelector('#snowbank').getBoundingClientRect().top+1))
 await p.click('#raw')
 assert(await p.isHidden('#snowbank'))
 assert(!(await p.inputValue('#source')).includes('snowbank'))
 await p.click('#raw')
 await p.click('#snowToggle')
 assert(await p.isHidden('#snowbank'))
 await p.click('#snowToggle')
 await p.click('#newDoc')
 await p.keyboard.insertText('一篇新文章')
 assert(await p.isVisible('#snowbank'))
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await b.close()}
})()

