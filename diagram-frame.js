// Bundled into an opaque-origin sandbox. Only inert image data leaves the frame.
mermaid.initialize({
 startOnLoad:false,securityLevel:'strict',htmlLabels:false,theme:'base',
 maxTextSize:35000,maxEdges:600,suppressErrorRendering:true,deterministicIds:true,
 fontFamily:'Segoe UI, Microsoft YaHei, sans-serif',
 themeVariables:{primaryColor:'#edf4ff',primaryTextColor:'#243441',primaryBorderColor:'#7497bd',lineColor:'#596b7b',secondaryColor:'#edf7f1',tertiaryColor:'#fcf4e6',background:'#ffffff'},
 flowchart:{htmlLabels:false,useMaxWidth:true,curve:'basis'}
})
let queue=Promise.resolve()
addEventListener('message',event=>{
 if(event.source!==parent||!event.ports[0])return
 const port=event.ports[0]
 queue=queue.then(async()=>{
  const host=document.getElementById('work')
  try{
   const {svg}=await mermaid.render('manualGraph',event.data,host)
   const picture=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
   if(picture.localName!=='svg')throw Error('图表格式错误')
   picture.querySelectorAll('script,iframe,object,embed,image,foreignObject script').forEach(n=>n.remove())
   for(const element of picture.querySelectorAll('*')){
    for(const a of [...element.attributes]){
     if(/^on/i.test(a.name)||a.localName==='href'&&!a.value.startsWith('#'))element.removeAttribute(a.name)
    }
   }
   const box=picture.getAttribute('viewBox')?.split(/[ ,]+/).map(Number)
   if(box?.length===4&&box[2]>0&&box[3]>0){
    picture.setAttribute('width',Math.ceil(box[2]))
    picture.setAttribute('height',Math.ceil(box[3]))
   }
   picture.removeAttribute('style')
   port.postMessage({svg:new XMLSerializer().serializeToString(picture)})
  }catch(e){
   port.postMessage({error:String(e.message||e).slice(0,370)})
  }finally{host.replaceChildren();port.close()}
 })
})
