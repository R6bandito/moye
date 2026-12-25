const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('disk',(op,...args)=>ipcRenderer.sendSync('files',op,...args))

contextBridge.exposeInMainWorld('receiveDocs',callback=>{
 ipcRenderer.on('open-documents',(_,files)=>callback(files))
})

contextBridge.exposeInMainWorld('receiveFileChanges',callback=>ipcRenderer.on('file-changes',()=>callback()))
