// Local development only. GitHub Pages serves the static files directly.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = new Map([
  ['index.html','text/html'], ['style.css','text/css'], ['training.js','text/javascript'],
  ['movement.js','text/javascript'], ['inter.woff2','font/woff2'],
  ['app.js','text/javascript'], ['sw.js','text/javascript'], ['manifest.webmanifest','application/manifest+json'],
  ['icon.svg','image/svg+xml'], ['icon-192.png','image/png'], ['review.html','text/html'], ['icon-512.png','image/png']
]);
const host='127.0.0.1', port=8080;
http.createServer((req,res)=>{
  const name=req.url.split('?')[0].replace(/^\//,'') || 'index.html';
  if(!files.has(name)||!['GET','HEAD'].includes(req.method)){res.writeHead(404).end();return}
  res.setHeader('Content-Type',files.get(name));
  res.setHeader('Cache-Control','no-cache');
  if(req.method==='HEAD'){res.end();return}
  fs.createReadStream(path.join(__dirname,name)).on('error',()=>res.destroy()).pipe(res);
}).listen(port,host,()=>console.log('Open http://'+host+':'+port+' in your browser.'));
