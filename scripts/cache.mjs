import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const template=readFileSync('scripts/service-worker.js','utf8')
const files=readdirSync('dist',{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile() && f.name!=='sw.js')
  .map(f=>f.parentPath.slice(5)+(f.parentPath==='dist'?'':'/')+f.name)
  .sort()
const hash=createHash('sha256').update(template)
for(const f of files) hash.update(f).update(readFileSync('dist/'+f))
const shell=files.filter(f=>!f.startsWith('vision/'))
writeFileSync('dist/sw.js',template
  .replace('__VERSION__',hash.digest('hex').slice(0,16))
  .replace('/*SHELL*/',JSON.stringify(shell))
  .replace('/*FILES*/',JSON.stringify(files)))
