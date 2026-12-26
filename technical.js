import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import {chartView,diagramEditor} from './diagrams.js'

export const TechnicalCode=CodeBlockLowlight.extend({
 addNodeView(){
  return ({editor,node,getPos})=>{
   const dom=document.createElement('div')
   dom.className='code-panel'
   const bar=document.createElement('div')
   bar.className='code-tools'
   bar.contentEditable='false'
   const select=document.createElement('select')
   select.title='代码语言'
   select.setAttribute('aria-label',select.title)
   select.add(new Option('Mermaid','mermaid'))
   const languages={'':'自动识别',plaintext:'纯文本',c:'C',cpp:'C++',go:'Go',python:'Python',bash:'Bash',javascript:'JavaScript',typescript:'TypeScript',json:'JSON',rust:'Rust',sql:'SQL',xml:'HTML / XML',css:'CSS',yaml:'YAML',java:'Java'}
   for(const [key,name] of Object.entries(languages))select.add(new Option(name,key))
   function sync(n){
    const value=n.attrs.language||''
    if(!Array.from(select.options).some(opt=>opt.value===value))select.add(new Option(value,value))
    select.value=value
    select.disabled=!editor.isEditable
    const active=value.toLowerCase()==='mermaid'
    dom.classList.toggle('is-diagram',active)
    drawing.hidden=!active
    pre.hidden=active
    edit.hidden=!active||!editor.isEditable
    render(active?n.textContent:null)
   }
   select.onchange=()=>{
    const pos=getPos()
    if(!editor.isEditable||typeof pos!=='number')return
    editor.view.dispatch(editor.state.tr.setNodeMarkup(pos,null,{...node.attrs,language:select.value||null}))
    editor.commands.focus()
   }
   const copy=document.createElement('button')
   copy.textContent='复制代码'
   let timer
   copy.onclick=async()=>{
    try{
     await navigator.clipboard.writeText(node.textContent)
     copy.classList.add('copied')
     copy.textContent='已复制'
    }catch{copy.classList.remove('copied');copy.textContent='复制失败'}
    clearTimeout(timer)
    timer=setTimeout(()=>{copy.classList.remove('copied');copy.textContent='复制代码'},1500)
   }
   const edit=document.createElement('button')
   edit.className='diagram-edit'
   edit.textContent='编辑图表'
   edit.onclick=()=>diagramEditor(editor,node,getPos)
   bar.append(select,copy,edit)
   const drawing=document.createElement('div')
   const render=chartView(drawing)
   drawing.onclick=e=>{
    if(editor.isEditable)edit.click()
    else if(e.target.tagName==='IMG')e.target.dispatchEvent(new CustomEvent('preview-chart',{bubbles:true}))
   }
   const pre=document.createElement('pre')
   const contentDOM=document.createElement('code')
   function updateNumbers(){
    if(!dom.classList.contains('number-code')){
     pre.removeAttribute('data-lines')
     return
    }
    const count=node.textContent.split('\n').length
    pre.dataset.lines=Array.from({length:count},(_,index)=>index+1).join('\n')
   }
   dom.addEventListener('toggle-lines',updateNumbers)
   pre.append(contentDOM)
   dom.append(bar,pre,drawing)
   sync(node)
   return {dom,contentDOM,
    update(next){
     if(next.type!==node.type)return false
     if(node.attrs.language!==next.attrs.language||(!drawing.hidden&&node.textContent!==next.textContent))sync(next)
     node=next
     if(dom.classList.contains('number-code'))updateNumbers()
     return true
    },
    stopEvent:event=>bar.contains(event.target)||drawing.contains(event.target),
    ignoreMutation:m=>m.type!=='selection'&&(bar.contains(m.target)||drawing.contains(m.target)||(m.target===pre||m.target===dom)&&m.type==='attributes'),
    destroy(){clearTimeout(timer);render(null)}
   }
  }
 }
})
