import {change} from './model.mjs'
export function identity(c){
 if(!c?.sub||c.token_use!=='id'||String(c.email_verified)!=='true')return null
 const groups=String(c['cognito:groups']||'').split(/[\s,\[\]"]+/)
 return {id:c.sub,admin:groups.includes('Admins')}
}
export function view(state,user){
 return {...state,admin:user.admin,runs:state.runs.map(({owner,...r})=>({...r,mine:owner===user.id}))}
}
export function update(state,a,user){
 if(!user.admin && a.type!=='claim' && (a.type==='need'||state.runs.find(r=>r.id===a.id)?.owner!==user.id))
 throw Error('This action requires the pickup owner or an administrator.')
 const next=change(state,a)
 if(a.type==='claim')next.runs[0].owner=user.id
 return next
}
