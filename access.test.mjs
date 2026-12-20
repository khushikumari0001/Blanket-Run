import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from './api/model.mjs'
import {identity,update,view} from './api/access.mjs'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('verified identity and trusted roles',()=>{
 const c={sub:'a',email_verified:'true',token_use:'id','cognito:groups':'[Admins]'}
 assert.equal(identity(c).admin,true)
 assert.equal(identity({...c,email_verified:false}),null)
 assert.equal(identity({...c,token_use:'access'}),null)
 assert.equal(identity({...c,'cognito:groups':'NonAdmins'}).admin,false)
})
test('server enforces owner and admin',()=>{
 const a={id:'a'},b={id:'b'},admin={id:'c',admin:true}
 const s=update(initial(),{version:0,type:'claim',name:'Test',points:0,shelters:0,item:2,qty:1,owner:'b'},a)
 assert.equal(view(s,b).runs[0].mine,false)
 const pickup={version:1,id:1,type:'pickup'}
 assert.throws(()=>update(s,pickup,b))
 assert.throws(()=>update(s,{...pickup,type:'need',shelters:0,item:2,qty:7},a))
 assert.equal(update(s,pickup,a).version,2)
 assert.equal(update(s,pickup,admin).version,2)
})
test('local verification, recovery and session invalidation',async()=>{
 const cwd=process.cwd()
 process.chdir(mkdtempSync(join(tmpdir(),'blanket-test-')))
 try{
 const {auth,current}=await import('./local-auth.mjs')
 const code=()=>readFileSync('local-inbox.txt','utf8').slice(-6)
 const user={email:'test@example.org',pass:'Example123!'}
 const run=(type,fields={})=>auth({...user,type,...fields})
 run('signup')
 assert.throws(()=>run('login'))
 assert.throws(()=>run('verify',{code:'bad'}))
 run('verify',{code:code()})
 const {token}=run('login')
 assert.ok(current(token))
 run('forgot')
 run('reset',{code:code(),pass:'Replacement123!'})
 assert.equal(current(token),undefined)
 assert.throws(()=>run('login'))
 const next=run('login',{pass:'Replacement123!'})
 auth({type:'logout'},next.token)
 assert.equal(current(next.token),undefined)
 }finally{process.chdir(cwd)}
})
