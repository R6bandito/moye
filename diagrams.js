import {notify} from './focus-restore.js'
let engine,serial=Promise.resolve()
function load(){
 if(engine)return engine
 const frame=document.createElement('iframe')
 frame.setAttribute('sandbox','allow-scripts')
 frame.setAttribute('aria-hidden','true')
 frame.tabIndex=-1
 frame.style.cssText='position:fixed;left:-4000px;top:0;width:1200px;height:850px;visibility:hidden;border:none'
 engine=new Promise(resolve=>{frame.onload=()=>resolve(frame)})
 const policy="default-src 'none'; script-src 'sha256-"+__DIAGRAM_HASH__+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'"
 frame.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><div id="work"></div><script>'+__DIAGRAM_JS__+'</script>'
 document.body.append(frame)
 return engine
}
async function render(text){
 if(!text.trim())throw Error('请填写图表内容')
 if(text.length>35000)throw Error('图表代码超过 35,000 字符')
 const frame=await load()
 return new Promise((resolve,reject)=>{
  const ch=new MessageChannel()
  const timeout=setTimeout(()=>{
   frame.remove()
   engine=null
   ch.port1.close()
   reject(Error('绘图超时，请简化图表后重试'))
  },14000)
  ch.port1.onmessage=({data})=>{
   clearTimeout(timeout)
   ch.port1.close()
   if(data.error)return reject(Error(data.error))
   const bytes=new TextEncoder().encode(data.svg)
   let bin=''
   for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192))
   resolve('data:image/svg+xml;base64,'+btoa(bin))
  }
  frame.contentWindow.postMessage(text,'*',[ch.port2])
 })
}

export function chartView(box){
 let revision=0,timer,finish
 box.contentEditable='false'
 box.className='diagram-view'
 function update(source,delay=0){
  const ticket=++revision
  clearTimeout(timer)
  finish?.()
  box.replaceChildren()
  if(source===null){box.pending=null;return}
  box.textContent='正在绘图…'
  box.pending=new Promise(resolve=>{
   finish=resolve
   timer=setTimeout(()=>{
    const run=async()=>{
     if(ticket!==revision||!box.isConnected)return
     try{
      const src=await render(source)
      if(ticket!==revision)return
      const img=document.createElement('img')
      img.alt='Mermaid 图表'
      img.src=src
      await img.decode()
      if(ticket===revision)box.replaceChildren(img)
     }catch(error){
      if(ticket!==revision)return
      const err=document.createElement('div')
      err.className='diagram-error'
      err.textContent='图表未能渲染 · '+error.message
      box.replaceChildren(err)
     }
    }
    serial=serial.then(run,run)
    serial.finally(resolve)
   },delay)
  })
 }
 return update
}
export function diagramEditor(editor,node,getPos){
 if(!editor?.isEditable)return
 const dialog=document.createElement('dialog')
 dialog.id='diagramForm'
 dialog.innerHTML='<form><strong>Mermaid 图表</strong><div class="diagram-body"><textarea aria-label="图表代码" spellcheck="false"></textarea><div></div></div><div class="row"><button class="cancel end" type="button">取消</button><button class="confirm">应用</button></div></form>'
 const field=dialog.querySelector('textarea')
 const preview=dialog.querySelector('.diagram-body>div')
 const update=chartView(preview)
 const example='flowchart LR\n    A[读取数据] --> B{校验通过?}\n    B -->|是| C[处理数据]\n    B -->|否| D[记录错误]'
 field.value=node?.textContent||example
 const apply=dialog.querySelector('.confirm')
 function refresh(){
  apply.disabled=true
  update(field.value,290)
  const pending=preview.pending
  pending.then(()=>{
   if(pending===preview.pending)apply.disabled=!preview.querySelector('img')
  })
 }
 field.oninput=refresh
 field.onkeydown=e=>{
  if(e.key==='Tab'&&!e.shiftKey){
   e.preventDefault()
   document.execCommand('insertText',false,'    ')
  }
 }
 dialog.querySelector('.cancel').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const raw=field.value
  if(apply.disabled||!raw.trim()||editor.isDestroyed||!editor.isEditable)return
  const chain=editor.chain().focus()
  if(node){
   const pos=getPos()
   if(typeof pos!=='number'||editor.state.doc.nodeAt(pos)!==node)return notify('图表已修改，请重新打开')
   chain.command(({tr})=>{
    tr.replaceWith(pos+1,pos+node.nodeSize-1,editor.schema.text(raw))
    return true
   })
  }else{
   chain.insertContent({type:'codeBlock',attrs:{language:'mermaid'},content:[{type:'text',text:raw}]})
  }
  dialog.close()
  chain.run()
 }
 document.body.append(dialog)
 dialog.onclose=()=>{update(null);dialog.remove()}
 dialog.showModal()
 refresh()
 field.focus()
 if(!node)field.select()
}
