// Serve only the public game, even when private notes are next to it.
import http from 'node:http'
import fs from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg'}
const port=18766
http.createServer((req,res)=>{
  let path=req.url.split('?')[0]
  if(path==='/') path='/index.html'
  if(!/^\/(index\.html|game\.js|style\.css|assets\/[\w-]+\.(woff2|svg|png|jpg|mp3))$/.test(path)){
    res.writeHead(404).end()
    return
  }
  fs.readFile(fileURLToPath(new URL('.'+path,import.meta.url)),(error,data)=>{
    if(error) res.writeHead(404).end()
    else res.writeHead(200,{'Content-Type':types[extname(path)], 'Cache-Control':'no-store'}).end(data)
  })
}).listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port+'   |   Ctrl+C stops the server.'))
