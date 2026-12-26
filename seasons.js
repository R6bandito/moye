import { winter } from './winter.js'
import { summer } from './summer.js'

export function seasons(scroll,page,button,paint){
 const snow=winter(document.getElementById('snow'),document.getElementById('snowbank'),scroll)
 const breeze=summer(document.getElementById('summer'),scroll,page)
 let doc,prefs,active,timer

 function configure(options){
  prefs=options
  clearTimeout(timer)
  let scene=prefs.season
  if(scene==='auto'){
   const today=new Date()
   const month=today.getMonth()+1
   scene=month>=4&&month<=9?'summer':'winter'
   const midnight=new Date(today.getFullYear(),today.getMonth(),today.getDate()+1)
   timer=setTimeout(()=>configure(prefs),midnight-today+100)
  }
  const warm=scene==='summer'
  button.classList.toggle('summer',warm)
  button.innerHTML=warm?'<i data-lucide="leaf"></i>':'<i data-lucide="snowflake"></i>'
  button.setAttribute('aria-pressed',String(prefs.snow))
  button.title=(prefs.snow?'关闭':'开启')+(warm?'盛夏晚风':'静夜初雪')+' · 右键切换季节'
  button.setAttribute('aria-label',button.title)
  paint()
  const next=prefs.snow?scene:null
  if(next==='winter'){
   breeze.stop()
   snow.open(doc)
   snow.enable(true,prefs.density)
  }else{
   snow.enable(false)
   if(next==='summer'&&doc)breeze.start(prefs.density)
   else breeze.stop()
  }
  active=next
 }
 function open(next){
  doc=next
  if(active==='winter')snow.open(doc)
  else if(active==='summer'){
   if(doc)breeze.start(prefs.density)
   else breeze.stop()
  }
 }
 return {configure,open,repaint:snow.repaint}
}
