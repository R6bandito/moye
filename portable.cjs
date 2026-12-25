const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
process.chdir(__dirname)
const dest=path.resolve('build/desktop'),zip=path.resolve('runtime.zip')
const electron=require('electron/package.json').version
const checks=require('electron/checksums.json')
const expected=checks['electron-v'+electron+'-win32-x64.zip']
if(!expected||!fs.existsSync(zip)||crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex')!==expected)
 throw Error('缺少匹配且通过 SHA256 校验的 runtime.zip，请参阅 README.md')
fs.mkdirSync(dest,{recursive:true})
const exe=path.join(dest,'墨页.exe')
if(!fs.existsSync(exe)){
 // A renderer-only preview may already exist. Refuse an incomplete or
 // unrelated runtime instead of overwriting arbitrary files.
 if(fs.readdirSync(dest).some(n=>n!=='resources'))throw Error('build/desktop 已有非预览文件，请移走旧构建目录')
 const resources=path.join(dest,'resources')
 if(fs.existsSync(resources)&&fs.readdirSync(resources).some(n=>n!=='app'))throw Error('build/desktop 已有旧运行时，请移走旧构建目录')
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Add-Type -AssemblyName System.IO.Compression.FileSystem;[System.IO.Compression.ZipFile]::ExtractToDirectory($env:MOYE_ZIP,$env:MOYE_STAGE)'],{windowsHide:true,env:{...process.env,MOYE_ZIP:zip,MOYE_STAGE:dest}})
 fs.renameSync(path.join(dest,'electron.exe'),exe)
 const defaultApp=path.join(resources,'default_app.asar')
 if(fs.existsSync(defaultApp))fs.unlinkSync(defaultApp)
}
if(fs.readFileSync(path.join(dest,'version'),'utf8').trim()!==electron)throw Error('预览运行时版本不匹配')
process.env.MOYE_BUILD_DIR=path.join(dest,'resources/app')
require('./desktop.cjs')
require('./offline.cjs')
console.log('Portable preview:',exe)
