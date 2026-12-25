require('./test-env.cjs')
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const root=fs.mkdtempSync(path.resolve('build/test-fixtures/.replace-check-'))
const a=path.join(root,'a.md'),b=path.join(root,'b.md')
let selected=a,fail=false
const electron={app:{getPath:()=>root,whenReady:()=>({then(){}}),on(){}},dialog:{showOpenDialogSync:()=>[selected]}}
const io=Object.create(fs)
io.renameSync=(tmp,file)=>{
 if(fail&&file===b)throw Error('ENOSPC')
 fs.renameSync(tmp,file)
}
const init=require('vm').runInThisContext('(require)=>{'+fs.readFileSync('main.cjs','utf8')+'\nreturn actions}')
const api=init(id=>id==='electron'?electron:id==='node:fs'?io:require(id))
try{
 const before='测试手册\r\n\r\n0xAA',after=before.replace('AA','FF')
 const changes=[a,b].map(file=>({file,before,after}))
 for(const file of [a,b]){
  fs.writeFileSync(file,before)
  selected=file
  api.open()
 }
 fs.writeFileSync(b,'外部修改')
 assert.throws(()=>api.replaceFiles(changes),/变化|改变/)
 assert.equal(fs.readFileSync(a,'utf8'),before)
 assert.equal(fs.readFileSync(b,'utf8'),'外部修改')
 fs.writeFileSync(b,before)
 fail=true
 assert.throws(()=>api.replaceFiles(changes),/ENOSPC/)
 assert.equal(fs.readFileSync(a,'utf8'),before)
 assert.equal(fs.readFileSync(b,'utf8'),before)
 fail=false
 api.replaceFiles(changes)
 for(const f of [a,b]){
  assert.equal(fs.readFileSync(f,'utf8'),after)
  assert.equal(api.history(f)[0].raw,before)
 }
 console.log('conflict, rollback, history, CRLF passed')
}finally{fs.rmSync(root,{recursive:true})}
