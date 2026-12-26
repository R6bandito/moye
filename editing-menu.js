import {createIcons,Heading,ChevronRight,Check,Type,List,ListOrdered,ListTodo,IndentIncrease,IndentDecrease,
 Quote,Plus,Undo2,Redo2,Copy,Search,Eraser,Bold,Italic,Underline,Strikethrough,Code,Link,Unlink,
 ArrowUp,ArrowDown,Minus,FileText,ImagePlus,Pencil,Trash2,ZoomIn,WrapText,Table2,AlignLeft,
 AlignCenter,AlignRight,SquareFunction,Braces} from 'lucide'
import {labels} from './writing.js'
import {notify} from './focus-restore.js'

const icons={Heading,ChevronRight,Check,Type,List,ListOrdered,ListTodo,IndentIncrease,IndentDecrease,
 Quote,Plus,Undo2,Redo2,Copy,Search,Eraser,Bold,Italic,Underline,Strikethrough,Code,Link,Unlink,
 ArrowUp,ArrowDown,Minus,FileText,ImagePlus,Pencil,Trash2,ZoomIn,WrapText,Table2,AlignLeft,
 AlignCenter,AlignRight,SquareFunction,Braces}

function glyph(name){
 const i=document.createElement('i')
 i.dataset.lucide=name
 return i
}

function place(panel,x,y,owner){
 const margin=7
 const width=panel.offsetWidth
 if(owner){
  const rect=owner.getBoundingClientRect()
  x=rect.right+4
  const left=x+width>innerWidth-margin
  panel.style.setProperty('--slide',left?'5px':'-5px')
  if(left)x=rect.left-width-4
  y=rect.top-7
 }
 panel.style.left=Math.max(margin,Math.min(x,innerWidth-width-margin))+'px'
 panel.style.top=Math.max(margin,Math.min(y,innerHeight-panel.offsetHeight-margin))+'px'
}

// The flyout belongs to the same popup so clicks in either panel keep the selection.
export function editingMenu(popup,event,items,restore){
 let owner,sub,timer
 function collapse(){
  clearTimeout(timer)
  sub?.remove()
  owner?.setAttribute('aria-expanded','false')
  owner=sub=null
 }
 function expand(button,children){
  clearTimeout(timer)
  if(button===owner||popup.hidden||!popup.contains(button))return
  collapse()
  owner=button
  button.setAttribute('aria-expanded','true')
  sub=document.createElement('div')
  sub.className='menu flyout'
  sub.onpointerenter=()=>clearTimeout(timer)
  populate(sub,children)
  popup.append(sub)
  createIcons({icons,root:sub})
  place(sub,0,0,button)
 }
 function populate(panel,entries){
  for(const entry of entries){
   if(!entry){
    panel.append(document.createElement('hr'))
    continue
   }
   if(entry.toolbar){
    const bar=document.createElement('div')
    bar.className='format-bar'
    populate(bar,entry.toolbar)
    panel.append(bar)
    continue
   }
   const [symbol,label,action,options={}]=entry
   const button=document.createElement('button')
   button.type='button'
   button.disabled=!!options.disabled
   if(panel.className==='format-bar')button.title=label
   button.setAttribute('aria-label',label)
   if(symbol)button.append(glyph(symbol))
   if(options.level!==undefined){
    const prefix=document.createElement('small')
    prefix.textContent=options.level?'H'+options.level:'¶'
    button.append(prefix)
    button.dataset.level=options.level
   }
   if(panel.className!=='format-bar'){
    const title=document.createElement('span')
    title.textContent=label
    button.append(title)
   }
   if(options.checked!==undefined){
    button.setAttribute('aria-pressed',String(options.checked))
    if(options.checked&&panel.className!=='format-bar')button.append(glyph('check'))
   }
   if(options.key){
    const hint=document.createElement('kbd')
    hint.textContent=options.key
    button.append(hint)
   }
   const nested=Array.isArray(action)
   if(nested){
    button.setAttribute('aria-expanded','false')
    button.append(glyph('chevron-right'))
   }
   if(panel===popup)button.onpointerenter=()=>{
    clearTimeout(timer)
    timer=setTimeout(()=>{
     if(nested)expand(button,action)
     else collapse()
    },145)
   }
   button.onmousedown=e=>e.preventDefault()
   button.onclick=()=>{
    if(nested)return expand(button,action)
    collapse()
    popup.hidden=true
    try{action()}finally{restore()}
   }
   panel.append(button)
  }
 }
 popup.replaceChildren()
 popup.classList.add('editing-menu')
 popup.hidden=false
 popup.scrollTop=0
 populate(popup,items)
 createIcons({icons,root:popup})
 place(popup,event.clientX,event.clientY)
 popup.onscroll=()=>{if(owner)place(sub,0,0,owner)}
 popup.onkeydown=e=>{
  const inSub=sub?.contains(e.target)
  const buttons=[...(inSub?sub:popup).querySelectorAll('button:enabled')].filter(b=>inSub||!sub?.contains(b))
  const index=buttons.indexOf(e.target)
  if(e.key==='Tab'){
   collapse()
   popup.hidden=true
   restore()
  }else if(e.key==='ArrowRight'&&e.target.hasAttribute('aria-expanded')){
   e.target.click()
   sub.querySelector('button:enabled')?.focus()
  }else if((e.key==='ArrowLeft'||e.key==='Escape')&&owner){
   owner.focus()
   collapse()
  }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   buttons[(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()
  }else return
  e.preventDefault()
  e.stopPropagation()
 }
 popup.querySelector('button:enabled')?.focus({preventScroll:true})
}

function headingItems(editor){
 const current=editor.getAttributes('heading').level
 const levels=['正文','一级标题','二级标题','三级标题','四级标题','五级标题','六级标题']
 const set=level=>level?editor.chain().focus().setHeading({level}).run():editor.chain().focus().setParagraph().run()
 const rows=levels.map((label,level)=>[null,label,()=>set(level),{
  level,checked:level?editor.isActive('heading',{level}):editor.isActive('paragraph'),key:'Ctrl Alt '+level
 }])
 if(current)rows.push(null,['arrow-up','标题升级',()=>set(current-1),{disabled:current===1}],
  ['arrow-down','标题降级',()=>set(current+1),{disabled:current===6}])
 return rows
}

export async function copyText(value){
 try{await navigator.clipboard.writeText(value);notify('已复制')}
 catch{notify('无法访问剪贴板，请检查复制权限')}
}

export function editLink(editor,ask){
 const url=editor.getAttributes('link').href||''
 ask(url?'编辑链接':'插入链接',url,value=>{
  const href=value.trim()
  const chain=editor.chain().focus()
  if(url)chain.extendMarkRange('link')
  if(!href)return chain.unsetLink().run()
  if(/[\u0000-\u0020]/.test(href)||(/^[\w+.-]+:/.test(href)&&!/^(https?:\/\/|mailto:|tel:)/i.test(href))){
   return notify('请填写有效的网址、邮箱链接或相对路径')
  }
  if(!url&&editor.state.selection.empty){
   chain.insertContent({type:'text',text:href,marks:[{type:'link',attrs:{href}}]}).unsetLink().run()
  }else chain.setLink({href}).run()
 })
}

export function formatItems(editor,{ask,notice,insertItems,find,alignColumn}){
 const run=()=>editor.chain().focus()
 const active=name=>({checked:editor.isActive(name)})
 const {selection}=editor.state
 const copy=()=>copyText(editor.markdown.serialize({type:'doc',content:selection.content().content.toJSON()}))
 const items=[]
 const link=editor.getAttributes('link').href
 if(!selection.empty)items.push({toolbar:[
  ['bold','加粗',()=>run().toggleBold().run(),active('bold')],
  ['italic','斜体',()=>run().toggleItalic().run(),active('italic')],
  ['underline','下划线',()=>run().toggleUnderline().run(),active('underline')],
  ['strikethrough','删除线',()=>run().toggleStrike().run(),active('strike')],
  ['code','行内代码',()=>run().toggleCode().run(),active('code')],
  ['link',link?'编辑链接':'插入链接',()=>editLink(editor,ask),active('link')]
 ]},null)
 if(link)items.push(...(selection.empty?[['pencil','编辑链接',()=>editLink(editor,ask)]]:[]),
  ['copy','复制链接',()=>copyText(link)],
  ['unlink','移除链接',()=>run().extendMarkRange('link').unsetLink().run()],null)
 const quoted=editor.isActive('blockquote')
 const quotes=[['quote','普通引用',()=>notice(null)],...Object.entries(labels).map(([type,title])=>
  ['quote',(quoted?'切换为':'')+title+'块',()=>notice(type)])]
 if(quoted)items.push(...quotes,['minus','取消引用',()=>run().unsetBlockquote().run()],null)
 if(editor.isActive('table')){
  items.push(['table-2','行与列',[
   ['plus','上方加行',()=>run().addRowBefore().run()],['plus','下方加行',()=>run().addRowAfter().run()],
   ['plus','左侧加列',()=>run().addColumnBefore().run()],['plus','右侧加列',()=>run().addColumnAfter().run()],
   null,['minus','删除行',()=>run().deleteRow().run()],['minus','删除列',()=>run().deleteColumn().run()],
   ['trash-2','删除表格',()=>run().deleteTable().run()]]],
   ...[['left','左对齐'],['center','居中'],['right','右对齐']].map(([value,label])=>['align-'+value,'整列'+label,()=>alignColumn(value)]),
   ['copy','复制表格为 Markdown',()=>{
    const cell=selection.$anchorCell||selection.$from
    for(let depth=cell.depth;depth>0;depth--){
     if(cell.node(depth).type.name==='table')return copyText(editor.markdown.serialize(cell.node(depth).toJSON()))
    }
   }],null)
 }else{
  const lists=[['list','无序列表',()=>run().toggleBulletList().run(),active('bulletList')],
   ['list-ordered','有序列表',()=>run().toggleOrderedList().run(),active('orderedList')],
   ['list-todo','任务清单',()=>run().toggleTaskList().run(),active('taskList')]]
  const kind=editor.isActive('taskItem')?'taskItem':'listItem'
  if(editor.isActive(kind))lists.push(null,
   ['indent-increase','增加缩进',()=>run().sinkListItem(kind).run(),{disabled:!editor.can().sinkListItem(kind)}],
   ['indent-decrease','减少缩进',()=>run().liftListItem(kind).run(),{disabled:!editor.can().liftListItem(kind)}])
  items.push(['heading','正文与标题',headingItems(editor)],['list','列表',lists])
  if(!quoted)items.push(['quote','引用与提示块',quotes])
 }
 items.push(['plus','插入',insertItems],null)
 if(!selection.empty){
  items.push(['eraser','清除格式',()=>run().unsetAllMarks().run()],['copy','复制为 Markdown',copy])
 }
 items.push(['search','查找与替换',find,{key:'Ctrl H'}],null,
  ['undo-2','撤销',()=>run().undo().run(),{disabled:!editor.can().undo(),key:'Ctrl Z'}],
  ['redo-2','重做',()=>run().redo().run(),{disabled:!editor.can().redo(),key:'Ctrl Y'}])
 return items
}
