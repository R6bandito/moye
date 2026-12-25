require('./test-env.cjs')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const mode=process.argv[2]
const root=mode?process.argv[3]:fs.mkdtempSync(path.resolve('build/test-fixtures/.save-check-'))
const file=path.join(root,'manual.md')
const original='# 接口说明\r\n\r\n初稿\r\n'
const fake={app:{getPath:()=>root,whenReady:()=>({then(){}}),on(){}},dialog:{showOpenDialogSync:()=>[file]}}
const realRename=fs.renameSync
const io=Object.create(fs)
io.renameSync=(a,b)=>{
 if(b===file&&mode==='crash')process.exit(17)
 if(b===file&&mode==='full')throw Error('ENOSPC')
 realRename(a,b)
}
const backend=require('vm').runInThisContext('(require)=>{'+fs.readFileSync('main.cjs','utf8')+'\nreturn actions}')
const disk=backend(id=>id==='electron'?fake:id==='node:fs'?io:require(id))
if(mode){
 disk.open()
 disk.save(file,'保存中的新内容')
}else{
 fs.writeFileSync(file,original)
 disk.open()
 disk.save(file,'已写回版本')
 assert.equal(disk.history(file)[0].raw,original)
 assert.equal(fs.readFileSync(file,'utf8'),'已写回版本')
 for(const test of ['crash','full']){
  const proc=require('child_process').spawnSync(process.execPath,[__filename,test,root])
  if(test==='crash')assert.equal(proc.status,17)
  else assert.match(proc.stderr.toString(),/ENOSPC/)
  assert.equal(disk.pending()[0].content,'保存中的新内容')
  assert.equal(fs.readFileSync(file,'utf8'),'已写回版本')
  console.log(test,'OK')
 }
 fs.writeFileSync(file,'外部程序修改')
 assert.throws(()=>disk.save(file,'编辑器修改'),/磁盘/)
 assert.equal(disk.pending()[0].content,'编辑器修改')
 assert.equal(fs.readFileSync(file,'utf8'),'外部程序修改')
 console.log('conflict and history OK')
 fs.rmSync(root,{recursive:true})
}
