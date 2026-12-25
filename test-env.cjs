const fs=require('node:fs'),path=require('node:path')
// Every generated test input, temporary profile and screenshot stays in build/.
process.chdir(__dirname)
for(const dir of ['build/test-fixtures','build/test-output'])fs.mkdirSync(path.resolve(dir),{recursive:true})
