import {resolveSection} from './preflight.js'
function readerStyles(){
 const ui=Array.from(document.querySelectorAll('style')).at(-1).textContent
 const rules=ui.split('\n').filter(s=>/^(?:\.tiptap|\.hljs|blockquote|td,|th\{|pre\{|code\{|:not\(pre\)|figcaption|\.code-panel)/.test(s)).join('\n')
 return rules+`
 *{box-sizing:border-box}
 body{background:#fff;margin:0;color:#292925}
 article.tiptap{max-width:var(--width,748px);width:90%;margin:auto;padding:48px 0;min-height:auto}
 .tiptap :is(img,.katex,div[data-type]){cursor:auto}
 .tiptap a{color:#2765a0}
 .viewer-link{display:block;position:relative}
 .viewer-link input{position:absolute;opacity:0;width:1px;height:1px}
 .tiptap .viewer-link img{cursor:zoom-in}
 .viewer-link:focus-within img{outline:2px solid #649bce}
 @media screen{
  body:has(.viewer-link input:checked){overflow:hidden}
  .viewer-link:has(input:checked){position:fixed;inset:0;z-index:20;background:#141416ed;overflow:auto;cursor:zoom-out;overscroll-behavior:contain}
  .tiptap .viewer-link input:checked+img{max-width:none;width:auto;min-width:125vw;margin:0;cursor:zoom-out;border-radius:0;background:white}
 }
 @media print{.viewer-link input{display:none}}
 .tableWrapper{overflow-x:auto}
 .code-label{font:12px/1.6 Consolas,monospace;padding:10px 20px 0;color:#656565}
 @media print{article.tiptap{padding:0;width:100%}pre{white-space:pre-wrap}figure,blockquote,tr{break-inside:avoid}h1,h2,h3{break-after:avoid}}
 `
}

function staticArticle(editor){
 const article=document.createElement('article')
 article.className='tiptap'
 for(const child of editor.view.dom.childNodes)article.append(child.cloneNode(true))
 for(const panel of article.querySelectorAll('.code-panel.is-diagram')){
  const img=panel.querySelector('.diagram-view img')
  if(!img)throw Error('图表未能完成渲染，请检查 Mermaid 语法')
  panel.replaceWith(img)
 }
 for(const box of article.querySelectorAll('li[data-checked] label input')){
  box.parentElement.textContent=box.checked?'☑':'☐'
 }
 for(const control of article.querySelectorAll('.code-tools')){
  const label=document.createElement('div')
  label.className='code-label'
  label.textContent=control.querySelector('select')?.value||''
  control.replaceWith(label)
 }
 article.querySelectorAll('script,iframe,link,meta,style,object,embed,form,button,input,textarea,select,base,.ProseMirror-trailingBreak,.ProseMirror-separator').forEach(n=>n.remove())
 const references=Array.from(article.querySelectorAll('[data-tech-ref]'),el=>[el,el.getAttribute('data-label')])
 const numbers=Array.from(article.querySelectorAll('[data-number]'),el=>[el,el.getAttribute('data-number')])
 for(const el of article.querySelectorAll('*')){
  el.classList.remove('ProseMirror-selectednode','selectedCell')
  for(const attr of [...el.attributes]){
   const key=attr.name
   if(key==='href'&&el.tagName==='A'&&/^(?:https?:|mailto:|#)/i.test(attr.value))continue
   if(key==='src'&&el.tagName==='IMG')continue
   if(!/^(?:class|title|alt|style|width|height|colspan|rowspan|start|data-notice|data-type|aria-hidden|xmlns|viewBox|viewbox|preserveAspectRatio|d|fill|encoding|mathvariant|displaystyle|scriptlevel|stretchy|fence|separator|accent|lspace|rspace|columnalign|columnspacing|rowspacing)$/.test(key))el.removeAttribute(key)
  }
  if(el.hasAttribute('style')&&/url\s*\(/i.test(el.getAttribute('style')))el.removeAttribute('style')
 }
 for(const [ref,label] of references){
  const text=document.createElement('span')
  text.className='reference'
  text.textContent=label
  ref.replaceWith(text)
 }
 for(const [node,label] of numbers){
  const caption=node.querySelector('figcaption')
  if(caption)caption.prepend(label+'　')
  else{
   const title=document.createElement('div')
   title.style.cssText='font:14px/1.8 Microsoft YaHei;color:#6b7179;text-align:center'
   title.textContent=label
   if(node.matches('.tableWrapper,table'))node.before(title)
   else if(node.matches('figure'))node.append(title)
   else{title.style.textAlign='right';node.append(title)}
  }
  node.removeAttribute('data-number')
 }
 return article
}
export function exportHTML(editor,doc,disk,assets,info){
 const article=staticArticle(editor)
 const headings=article.querySelectorAll('h1,h2,h3,h4,h5,h6')
 headings.forEach((el,i)=>{if(info.headings[i])el.id=info.headings[i].id})
 for(const a of article.querySelectorAll('a[href^="#"]')){
  a.setAttribute('href','#'+encodeURIComponent(resolveSection(a.getAttribute('href'),info)))
 }
 for(const img of article.querySelectorAll('img')){
  if(img.getAttribute('src')?.startsWith('data:image/svg+xml;base64,'))continue
  const data=assets.get(img.getAttribute('src'))
  if(!data)throw Error('有图片未完成检查，请检查图片路径')
  img.src=data
  if(img.closest('figure')&&!img.closest('a')){
   const wrap=document.createElement('label')
   const toggle=document.createElement('input')
   wrap.className='viewer-link'
   toggle.type='checkbox'
   toggle.setAttribute('aria-label','放大或收起图片')
   img.title='单击放大，再点一次收起'
   img.before(wrap)
   wrap.append(toggle,img)
  }
 }
 const math=article.querySelector('.katex')?(window.disk?disk('mathStyle'):Array.from(document.querySelectorAll('style')).find(s=>s.textContent.includes('@font-face')&&s.textContent.includes('KaTeX_Main'))?.textContent):''
 if(math===undefined)throw Error('未能载入公式字体')
 const title=document.createElement('title')
 title.textContent=doc.name
 const page=document.getElementById('page')
 for(const attr of ['width','size','leading','font','spacing','code-font','code-size','indent']){
  const val=page.style.getPropertyValue('--'+attr)
  if(val)article.style.setProperty('--'+attr,val)
 }
 const html='<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; img-src data:; font-src data:; base-uri &#39;none&#39;;">'+title.outerHTML+'<style>'+math+readerStyles()+'</style></head><body>'+article.outerHTML+'</body></html>'
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
 a.download=doc.name+'.html'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
