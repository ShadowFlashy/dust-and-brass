// Serve only the public game, even when private notes are next to it.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import http from 'node:http'
import fs from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.glb':'model/gltf-binary'}
const port=18766
// The optional Index launcher streams curls to same-origin local VR tabs only.
// Start reading on entry into VR and stop as soon as the last tab leaves.
const streams=new Set()
let helper
function indexSession(req,res){
  if(!process.argv.includes('--index') || req.headers.host!=='127.0.0.1:'+port ||
     req.headers['sec-fetch-site']!=='same-origin' || req.method!=='GET'){
    res.writeHead(403).end()
    return
  }
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'})
  res.flushHeaders()
  streams.add(res)
  res.on('close',()=>{
    streams.delete(res)
    if(!streams.size){helper?.kill();helper=null}
  })
  if(helper)return
  const child=helper=spawn('python',['-B',fileURLToPath(new URL('./src/index-input/curls.py',import.meta.url))],{windowsHide:true,stdio:['ignore','pipe','inherit']})
  createInterface({input:child.stdout}).on('line',line=>{
    if(helper===child && line.startsWith('{'))for(const tab of streams)if(!tab.writableNeedDrain)tab.write('data: '+line+'\n\n')
  })
  child.on('error',()=>console.warn('Python could not start. Controller animation remains available.'))
  child.on('exit',()=>{
    if(helper!==child)return
    helper=null
    for(const tab of streams)tab.end()
  })
}
process.on('exit',()=>helper?.kill())
http.createServer((req,res)=>{
  let path=req.url.split('?')[0]
  if(path==='/index-curls')return indexSession(req,res)
  if(path==='/') path='/index.html'
  if(!/^\/(index\.html|game\.js|style\.css|assets\/[\w-]+\.(woff2|svg|png|jpg|mp3|glb))$/.test(path)){
    res.writeHead(404).end()
    return
  }
  fs.readFile(fileURLToPath(new URL('.'+path,import.meta.url)),(error,data)=>{
    if(error) res.writeHead(404).end()
    else res.writeHead(200,{'Content-Type':types[extname(path)], 'Cache-Control':'no-store'}).end(data)
  })
}).listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port+'   |   Ctrl+C stops the server.'))
