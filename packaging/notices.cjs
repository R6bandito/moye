const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const packages=require('../package-lock.json').packages
const notices=['Moye third-party notices','This conservative list includes installed dependencies and build dependencies as well as those bundled with the application. Their respective terms apply to their code only. Electron runtime licenses are included separately as LICENSE and LICENSES.chromium.html. DOMPurify is used under the Apache-2.0 alternative.']
let count=0
for(const [location,locked] of Object.entries(packages).sort(([a],[b])=>a.localeCompare(b))){
 if(!location)continue
 const dir=path.join(root,location)
 if(!fs.existsSync(dir))continue
 const pkg=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8'))
 let files=fs.readdirSync(dir).filter(n=>/^(licen[cs]e|copying|notice|copyright)([-._].*|$)/i.test(n)&&fs.statSync(path.join(dir,n)).isFile())
 let texts=files.map(n=>n+'\n'+fs.readFileSync(path.join(dir,n),'utf8'))
 if(!texts.length&&['fastdom','strictdom'].includes(pkg.name)){
  const readme=fs.readFileSync(path.join(dir,'README.md'),'utf8')
  const section=readme.slice(readme.lastIndexOf('## License'))
  if(!section.includes('Permission is hereby granted')||!section.includes('Copyright'))throw Error('Missing MIT text: '+pkg.name)
  texts=[section]
 }
 if(!texts.length&&pkg.name==='@esbuild/win32-x64'){
  texts=['esbuild/LICENSE.txt\n'+fs.readFileSync(path.join(root,'node_modules/esbuild/LICENSE.md'),'utf8')]
 }
 if(!texts.length)throw Error('Missing license text: '+location)
 const declared=pkg.license||locked.license||(pkg.name==='khroma'?'MIT (from license file)':'')
 if(!declared)throw Error('Undeclared license: '+location)
 notices.push('='.repeat(72)+'\n'+pkg.name+' '+pkg.version+' | '+declared+'\n'+texts.join('\n\n'))
 count++
}
const output=notices.join('\n\n')+'\n'
if(require.main===module){fs.writeFileSync(path.join(root,'THIRD_PARTY_NOTICES.txt'),output);console.log('Third-party license entries:',count)}
module.exports=output
