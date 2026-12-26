const fonts={
 serif:'"Source Serif 4","Noto Serif SC","Songti SC",SimSun,serif',
 sans:'"Segoe UI","Microsoft YaHei",sans-serif',
 mono:'"Cascadia Mono",Consolas,"Microsoft YaHei",monospace'
}
const codeFonts={cascadia:'"Cascadia Mono",Consolas,monospace',consolas:'Consolas,monospace',jet:'"JetBrains Mono",Consolas,monospace'}
const layout={font:'serif',size:18,leading:1.84,spacing:1.12,width:748}
const scenes=[['summer','盛夏晚风'],['winter','静夜初雪'],['auto','跟随月份']]
const fields=[
 ['正文与段落',[
  ['正文字体','font',[['serif','衬线 · 思源宋体'],['sans','无衬线 · 微软雅黑'],['mono','等宽']]],
  ['字号','size',15,26,1,' px'],['行高','leading',1.4,2.4,.02,''],['段间距','spacing',0,2,.04,' em'],['版心宽度','width',520,980,4,' px']
 ]],
 ['技术写作',[
  ['代码字体','codeFont',[['cascadia','Cascadia Mono'],['consolas','Consolas'],['jet','JetBrains Mono（需已安装）']]],
  ['代码字号','codeSize',12,23,1,' px'],['Tab 缩进','indent',[[2,'2 个空格'],[4,'4 个空格']]],
  ['显示图、表和独立公式编号','numbers','switch']
 ]],
 ['界面',[
  ['外观','theme',[['day','日间'],['night','夜间'],['system','跟随系统']]],
  ['夜间图片与视频柔光','softMedia','switch'],
  ['季节特效','snow','switch'],['季节场景','season',scenes],['特效密度','density',[[.5,'稀疏'],[1,'适中'],[1.6,'密集']]]
 ]]
]
const storage='moye-preferences-v1'
const defaults={...layout,codeFont:'cascadia',codeSize:15,indent:4,numbers:true,theme:'day',softMedia:true,season:'summer',snow:!matchMedia('(prefers-reduced-motion: reduce)').matches,density:1,auto:true,delay:2000,interval:120000}
const saving=[
 ['自动写回原文件','auto','switch'],
 ['停止输入后保存','delay',[[600,'0.6 秒'],[2000,'2 秒'],[5000,'5 秒'],[10000,'10 秒']]],
 ['连续输入时保存间隔','interval',[[30000,'30 秒'],[60000,'1 分钟'],[120000,'2 分钟'],[300000,'5 分钟']]]
]
const el=id=>document.getElementById(id)
export function loadPreferences(existing){
 let saved
 try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
 const prefs={...defaults}
 if(!saved){
  const snow=localStorage.getItem('moye-snow')
  const theme=localStorage.getItem('moye-theme')
  if(existing||snow||theme||localStorage.getItem('moye-sidebar-width'))prefs.delay=600
  if(snow)prefs.snow=snow==='on'
  if(theme==='night')prefs.theme='night'
 }else{
  for(const [,name,type,min,max] of [...fields.flatMap(g=>g[1]),...saving]){
   const v=saved[name]
   if(Array.isArray(type)?type.some(([id])=>id===v):type==='switch'?typeof v==='boolean':Number.isFinite(v)&&v>=type&&v<=min)prefs[name]=v
  }
 }
 localStorage.setItem(storage,JSON.stringify(prefs))
 return prefs
}
export function setupPreferences(prefs,{paintTheme,weather,menu,updateTimers,desktop}){
 const system=matchMedia('(prefers-color-scheme: dark)')
 const page=el('page')
 const dialog=document.createElement('dialog')
 dialog.id='prefs'
 dialog.setAttribute('aria-label','偏好设置')
 dialog.innerHTML='<div class="pref-head"><strong>偏好设置</strong><button class="end" id="prefClose" aria-label="关闭偏好设置">✕</button></div><div class="pref-body"><nav><button id="writingPrefs">写作与外观</button><button id="savingPrefs">自动保存与恢复</button></nav><div id="prefPane"></div></div>'
 document.body.append(dialog)
 const pane=el('prefPane')
 function applyLayout(){
  for(const [name,value] of Object.entries({
   font:fonts[prefs.font],size:prefs.size+'px',leading:prefs.leading,spacing:prefs.spacing+'em',width:prefs.width+'px',
   'code-font':codeFonts[prefs.codeFont],'code-size':prefs.codeSize+'px',indent:prefs.indent
  }))page.style.setProperty('--'+name,value)
  page.classList.toggle('hide-numbers',!prefs.numbers)
  page.classList.toggle('soft-media',prefs.softMedia)
 }
 function appearance(){
  paintTheme(prefs.theme==='system'?system.matches:prefs.theme==='night')
 }
 function update(changes){
  localStorage.setItem(storage,JSON.stringify({...prefs,...changes}))
  Object.assign(prefs,changes)
  applyLayout()
  if('theme' in changes)appearance()
  if('snow' in changes||'density' in changes||'season' in changes)weather.configure(prefs)
  if('auto' in changes||'delay' in changes||'interval' in changes)updateTimers()
 }
 function field([title,name,type,max,step,unit]){
  const row=document.createElement('label')
  row.textContent=title
  row.className='pref-field'
  const input=document.createElement(Array.isArray(type)?'select':'input')
  input.name=name
  if(Array.isArray(type)){
   for(const [id,label] of type)input.add(new Option(label,id))
   input.value=String(prefs[name])
  }else if(type==='switch'){
   input.type='checkbox'
   input.setAttribute('role','switch')
   input.checked=prefs[name]
  }else{
   const number=document.createElement('output')
   number.textContent=prefs[name]+unit
   Object.assign(input,{type:'range',min:type,max,step,value:prefs[name]})
   row.append(number)
  }
  input.oninput=()=>{
   const value=type==='switch'?input.checked:typeof defaults[name]==='number'?Number(input.value):input.value
   update({[name]:value})
   if(row.querySelector('output'))row.querySelector('output').textContent=value+unit
   if(name==='auto'||name==='snow')syncDisabled()
  }
  row.append(input)
  return row
 }
 function syncDisabled(){
  for(const [name,enabled] of [['delay',prefs.auto],['interval',prefs.auto],['density',prefs.snow]]){
   const item=pane.querySelector('[name="'+name+'"]')
   if(item)item.disabled=!enabled
  }
  const notice=el('prefNotice')
  if(notice)notice.textContent=!desktop?'离线版只保存浏览器本地草稿。关闭自动保存后仍会暂存恢复稿，按 Ctrl S 下载 Markdown 文件。':
   prefs.auto?'已打开的文件会直接写回原路径，无需格式确认。发现外部更改时保留恢复稿并提示。未命名文档按 Ctrl S 选择路径。':
   '修改会单独暂存为恢复稿。切换文档或退出时会保留草稿，按 Ctrl S 才写回原文件。'
 }
 function section(title,rows){
  const heading=document.createElement('h3')
  heading.textContent=title
  pane.append(heading,...rows.map(field))
 }
 function display(savePage){
  el('writingPrefs').classList.toggle('on',!savePage)
  el('savingPrefs').classList.toggle('on',savePage)
  pane.replaceChildren()
  if(savePage){
   section('自动保存',desktop?saving:[['自动保存本地草稿','auto','switch'],...saving.slice(1)])
   const note=document.createElement('p')
   note.id='prefNotice'
   pane.append(note)
   section('恢复稿',[])
   const message=document.createElement('p')
   message.textContent=desktop?'恢复保护始终开启。关闭自动写回后，停笔约 0.6 秒暂存一次，连续输入每 10 秒暂存一次。重启时，有待恢复的文档会列在侧栏的「恢复稿」里。':'草稿保存在当前浏览器的本地存储中。清除浏览器数据会移除草稿。'
   pane.append(message)
  }else{
   for(const [title,rows] of fields)section(title,rows)
   const side=document.createElement('button')
   side.textContent='重置侧栏宽度'
   side.onclick=()=>el('sideGrip').ondblclick()
   pane.append(side)
   const reset=document.createElement('button')
   reset.textContent='恢复默认排版'
   reset.onclick=()=>{update(layout);display(false)}
   pane.querySelector('h3').append(reset)
  }
  syncDisabled()
  pane.scrollTop=0
 }
 el('writingPrefs').onclick=()=>display(false)
 el('savingPrefs').onclick=()=>display(true)
 el('prefClose').onclick=()=>dialog.close()
 el('settings').onclick=()=>{
  display(false)
  dialog.showModal()
 }
 el('style').onclick=()=>{
  const popup=el('popup')
  popup.classList.remove('editing-menu')
  popup.onscroll=popup.onkeydown=null
  popup.replaceChildren(...fields[0][1].map(field))
  popup.hidden=false
  const anchor=(el('style').getClientRects().length?el('style'):el('more')).getBoundingClientRect()
  popup.style.left=Math.max(6,Math.min(anchor.left,innerWidth-popup.offsetWidth-16))+'px'
  popup.style.top=anchor.bottom+'px'
 }
 el('themeToggle').onclick=()=>update({theme:document.documentElement.classList.contains('night')?'day':'night'})
 const toggle=el('snowToggle')
 toggle.onclick=()=>update({snow:!prefs.snow})
 toggle.oncontextmenu=event=>{
  event.preventDefault()
  const icons={summer:'leaf',winter:'snowflake',auto:'calendar-days'}
  menu(toggle,scenes.map(([season,title])=>[
   prefs.season===season?'check':icons[season],title,()=>update({season,snow:true})
  ]))
 }
 system.addEventListener('change',()=>{if(prefs.theme==='system')appearance()})
 applyLayout()
 appearance()
 weather.configure(prefs)
}
