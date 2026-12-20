import {initial} from './api/model.mjs'
import {update,view} from './api/access.mjs'
import {auth,current} from './local-auth.mjs'
import {createServer} from 'node:http'
import {readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs'
let state=existsSync('board.json')?JSON.parse(readFileSync('board.json')):initial()
createServer(async(req,res)=>{
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 try{
 const path=req.url.split('?')[0]
 res.setHeader('Cache-Control','no-store')
 if(req.headers.host!=='127.0.0.1:3000'&&req.headers.host!=='localhost:3000')return reply(403,{})
 if(path==='/api'||path==='/auth'){
 let body
 if(req.method==='POST'){
 if(req.headers['content-type']!=='application/json')return reply(415,{})
 let data=''
 req.setEncoding('utf8')
 for await(const chunk of req){data+=chunk;if(data.length>8192)throw Error('Too large')}
 body=JSON.parse(data)
 }
 const token=req.headers.authorization?.replace(/^Bearer /,'')
 if(path==='/auth')return reply(200,auth(body,token))
 const user=current(token)
 if(!user)return reply(401,{error:'Sign in required'})
 if(req.method==='POST'){
 const next=update(state,body,user)
 writeFileSync('board.tmp',JSON.stringify(next))
 renameSync('board.tmp','board.json')
 state=next
 }
 return reply(200,view(state,user))
 }
 const mime={'/auth.js':'text/javascript','/config.js':'text/javascript','/':'text/html','/app.js':'text/javascript','/style.css':'text/css'}[path]
 if(!mime)return reply(404,{})
 res.setHeader('Content-Type',mime+'; charset=utf-8')
 res.end(readFileSync('public'+(path==='/'?'/index.html':path)))
 }catch(e){reply(409,{error:e.message})}
}).listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))
