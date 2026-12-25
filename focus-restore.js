// Transient messages must never take keyboard focus away from the document.
let resume=()=>{}
export function notify(message){
 const old=document.getElementById('editorNotice')
 if(old)old.remove()
 const node=document.createElement('div')
 node.id='editorNotice'
 node.setAttribute('role','status')
 node.setAttribute('aria-live','polite')
 node.textContent=String(message)
 document.body.append(node)
 setTimeout(()=>node.remove(),5500)
 resume()
}
export function confirmWithFocus(message){
 const active=document.activeElement
 try{return window.confirm(message)}
 finally{
  requestAnimationFrame(()=>{
   // In a still-open dialog, stay inside that dialog. Never focus the page
   // through a modal or steal focus from an intentional input.
   if(active?.isConnected&&active.closest('dialog[open]')&&
      (!document.activeElement?.closest('dialog[open]')||document.activeElement===document.body)){
    active.focus({preventScroll:true})
   }else resume()
  })
 }
}
export function installFocusRecovery({getEditor,getDoc,getSource,popup}){
 let ticket=0
 function focusCurrent(force=false){
  const editor=getEditor(),doc=getDoc(),source=getSource()
  if(!editor||editor.isDestroyed||!doc||!editor.isEditable)return
  const id=++ticket
  requestAnimationFrame(()=>{
   if(id!==ticket||getEditor()!==editor||getDoc()!==doc||editor.isDestroyed||
     !editor.isEditable||!document.hasFocus()||document.querySelector('dialog[open]')||
     !popup.hidden)return
   const active=document.activeElement
   if(active===source&&!source.hidden)return
   if(editor.view.dom.contains(active)){
    // Chromium can report focus on the editor while the DOM selection still
    // points at a closed dialog or a transient status node. Restore the
    // ProseMirror selection as well, otherwise typing is silently dropped.
    const selection=window.getSelection()
    if(!selection?.anchorNode||!editor.view.dom.contains(selection.anchorNode)||
       !selection.focusNode||!editor.view.dom.contains(selection.focusNode))editor.view.focus()
    return
   }
   // A search box, select, code tool or another form takes precedence.
   if(active?.matches('input,textarea,select,[contenteditable="true"]')||
     active?.closest('[role="separator"],.article-player,.code-tools'))return
   // Restore after transient controls only, not arbitrary intentional focus.
   if(!force&&active&&active!==document.body&&active!==document.documentElement&&
     !active.closest('header,aside,#popup,#docMeta,#leave,dialog'))return
   if(!source.hidden&&!source.readOnly)source.focus({preventScroll:true})
   else editor.view.focus()
  })
 }
 resume=()=>focusCurrent()
 // A new deliberate click/focus cancels pending recovery.
 document.addEventListener('pointerdown',()=>{ticket++},true)
 document.addEventListener('focusin',e=>{
  if(e.target?.matches('input,textarea,select,[contenteditable="true"]'))ticket++
 },true)
 // close is not bubbling, so listen in the capture phase. This covers every
 // built-in dialog, including Escape and the preference/search dialogs.
 document.addEventListener('close',e=>{
  if(e.target instanceof HTMLDialogElement){
   setTimeout(()=>focusCurrent(),0)
  }
 },true)
 window.addEventListener('focus',()=>focusCurrent())
 return focusCurrent
}
