import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const result=await build({entryPoints:['src/model.js'],bundle:true,minify:true,write:false})
const read=f=>readFileSync('src/'+f,'utf8')
writeFileSync('index.html',read('template.html')+'<script>const plans='+read('plans.json')+';'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>')
