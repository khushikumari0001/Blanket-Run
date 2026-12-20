import {randomBytes,randomInt,scryptSync,timingSafeEqual,randomUUID} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
const users=new Map(existsSync('users.json')?JSON.parse(readFileSync('users.json')):[])
const sessions=new Map()
const save=()=>{writeFileSync('users.tmp',JSON.stringify([...users]));renameSync('users.tmp','users.json')}
function password(u,p){
 if(typeof p!=='string'||p.length<10||p.length>128)throw Error('Choose a password of 10–128 characters.')
 u.salt=randomBytes(16).toString('hex')
 u.hash=scryptSync(p,u.salt,64).toString('hex')
}
export function current(token){
 const s=sessions.get(token)
 if(s?.expires>Date.now())return s
 sessions.delete(token)
}
export function auth({type,email,pass,code},token){
 if(type==='logout'){sessions.delete(token);return {}}
 if(typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email))throw Error('Enter a valid email.')
 email=email.toLowerCase()
 let u=users.get(email)
 if(type==='signup'){
 if(u)throw Error('Account exists. Sign in or resend your code.')
 u={id:randomUUID(),verified:false}
 password(u,pass)
 users.set(email,u)
 }
 if(['signup','resend','forgot'].includes(type)){
 if(!u||u.verified!==(type==='forgot'))throw Error('Check your account or verification status.')
 u.code=String(randomInt(100000,1000000))
 u.until=Date.now()+600000
 u.tries=5
 save()
 writeFileSync('local-inbox.txt',email+' verification code: '+u.code)
 return {}
 }
 if(type==='verify'||type==='reset'){
 if(!u||u.verified!==(type==='reset')||!u.code||u.until<Date.now()||u.tries<=0)throw Error('Request a new code.')
 if(code!==u.code){u.tries--;save();throw Error('Incorrect code.')}
 if(type==='reset')password(u,pass)
 u.verified=true
 delete u.code
 for(const [k,s] of sessions)if(s.id===u.id)sessions.delete(k)
 save()
 return {}
 }
 if(type!=='login'||!u||!u.verified||typeof pass!=='string'||!timingSafeEqual(scryptSync(pass,u.salt,64),Buffer.from(u.hash,'hex')))throw Error('Check your password and verify your email first.')
 const key=randomBytes(32).toString('hex')
 sessions.set(key,{id:u.id,admin:email===process.env.ADMIN_EMAIL?.toLowerCase(),expires:Date.now()+3600000})
 return {token:key}
}
