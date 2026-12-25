const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {spawnSync,execFileSync}=require('node:child_process')
const edit=require('resedit')
const pkg=require('../package.json')
const version=pkg.version
const name='墨页'
const setup=name+'-Setup-'+version+'-x64.exe'
fs.mkdirSync(path.resolve('build'),{recursive:true})
const work=fs.mkdtempSync(path.resolve('build/pack-'))
const appFolder=path.join(work,'resources','app')
const out=path.resolve(process.env.MOYE_RELEASE_DIR||'发布')
fs.mkdirSync(out,{recursive:true})
const checks=require('../node_modules/electron/checksums.json')
const versionElectron=require('electron/package.json').version
const zip=path.resolve('runtime.zip')
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
if(digest(zip)!==checks['electron-v'+versionElectron+'-win32-x64.zip'])throw Error('Electron zip checksum mismatch')
execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Add-Type -AssemblyName System.IO.Compression.FileSystem;[System.IO.Compression.ZipFile]::ExtractToDirectory($env:MOYE_ZIP,$env:MOYE_STAGE)'],{windowsHide:true,env:{...process.env,MOYE_ZIP:zip,MOYE_STAGE:work}})
fs.unlinkSync(path.join(work,'resources','default_app.asar'))
process.env.MOYE_BUILD_DIR=appFolder
process.env.MOYE_VERSION=version
require('../desktop.cjs')
const icon=fs.readFileSync('packaging/moye.ico')
fs.writeFileSync(path.join(appFolder,'moye.ico'),icon)
const binary=path.join(work,'electron.exe')
const exe=edit.NtExecutable.from(fs.readFileSync(binary))
const res=edit.NtExecutableResource.from(exe)
const images=edit.Data.IconFile.from(icon).icons.map(i=>i.data)
const [group]=edit.Resource.IconGroupEntry.fromEntries(res.entries)
edit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,images)
const info=edit.Resource.VersionInfo.fromEntries(res.entries)[0]
info.setFileVersion(version+'.0')
info.setProductVersion(version+'.0')
for(const lang of info.getAllLanguagesForStringValues()){
 info.setStringValues(lang,{ProductName:name,CompanyName:'Moye',InternalName:'moye',FileDescription:name+' Markdown 编辑器',OriginalFilename:name+'.exe',FileVersion:version,ProductVersion:version})
}
info.outputToResourceEntries(res.entries)
res.outputResource(exe)
fs.writeFileSync(path.join(work,name+'.exe'),Buffer.from(exe.generate()),{flag:'wx'})
fs.unlinkSync(binary)
const notices=[]
for(const n of ['lucide','@tiptap/core','@tiptap/markdown','@tiptap/extension-table','@tiptap/extension-code-block-lowlight','@tiptap/extension-image','@tiptap/extension-mathematics','@tiptap/starter-kit','highlight.js','katex','marked','lowlight','yaml','mermaid']){
 const dir='node_modules/'+n
 if(!fs.existsSync(dir))throw Error('Missing dependency '+n)
 const license=fs.readdirSync(dir).find(f=>/^licen[cs]e(\.txt|\.md)?$/i.test(f))
 if(license)notices.push(n+'\r\n'+fs.readFileSync(path.join(dir,license),'utf8'))
}
fs.writeFileSync(path.join(work,'ThirdPartyNotices.txt'),notices.join('\r\n\r\n'))
const dirs=['',...fs.readdirSync(work,{recursive:true}).filter(n=>fs.statSync(path.join(work,n)).isDirectory())]
const lines=[],remove=[],folders=[]
for(const dir of dirs){
 const sub=dir?'\\'+dir:''
 lines.push('SetOutPath "$INSTDIR'+sub+'"')
 for(const f of fs.readdirSync(path.join(work,dir),{withFileTypes:true})){
  if(!f.isFile())continue
  const rel=path.join(dir,f.name)
  if(/["$\r\n]/.test(rel))throw Error(rel)
  lines.push('File "'+path.join(work,rel)+'"')
  remove.push('Delete "$INSTDIR\\'+rel+'"','IfFileExists "$INSTDIR\\'+rel+'" remove_failed 0')
 }
 if(dir)folders.unshift('RMDir "$INSTDIR'+sub+'"')
}
const checksForDirs=dirs.flatMap((dir,index)=>{
 const target='$INSTDIR'+(dir?'\\'+dir:'')
 const safe='safe_dir_'+index
 return [
  'System::Call \'kernel32::GetFileAttributesW(w "'+target+'") i .r0\'',
  'StrCmp $0 "-1" '+safe,
  'IntOp $R5 $0 & 0x400',
  'StrCmp $R5 "0" '+safe+' unsafe_reparse',
  safe+':'
 ]
})
const nsis=process.env.MAKENSIS||path.join(process.env.LOCALAPPDATA,'electron-builder/Cache/nsis/nsis-3.0.4.1/makensis.exe')
const script=fs.readFileSync('packaging/installer.nsi','utf8')
 .replaceAll('@VER@',version).replace('@OUT@',path.join(out,setup)).replaceAll('@ICON@',path.resolve('packaging/moye.ico'))
 .replace('@FILES@',lines.join('\r\n')).replace('@CHECKDIRS@',checksForDirs.join('\r\n')).replace('@REMOVE@',[...remove,...folders].join('\r\n'))
const nsi=work+'.nsi'
fs.writeFileSync(nsi,'\uFEFF'+script)
console.log('Stage',work,'Files',remove.length/2)
const run=spawnSync(nsis,['/V2','/INPUTCHARSET','UTF8',nsi],{windowsHide:true,encoding:'utf8',stdio:'inherit'})
if(run.error)throw run.error
if(run.status!==0)throw Error('NSIS '+run.status)
const sha=digest(path.join(out,setup))
fs.writeFileSync(path.join(out,setup+'.sha256'),sha+'  '+setup+'\r\n')
console.log(setup,sha,fs.statSync(path.join(out,setup)).size)
