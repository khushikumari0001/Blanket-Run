export function initial(){
 return {version:0,points:[['Cedar Community Hall','Oak Street',42,18],['Westside Library','Maple Avenue',26,32],['Riverside Church','River Road',38,14]], shelters:[['Haven House','Downtown',24,12],['North Star Shelter','North End',18,20],['Willow Family Center','West Park',30,8]],runs:[]}
}
export function available(s,key,id,item){
 return s[key][id][item]-s.runs.filter(r=>r[key]===id&&r.item===item&&r.status!=='Delivered').reduce((n,r)=>n+r.qty,0)
}
export function change(state,a){
 const s=structuredClone(state)
 const fail=message=>{throw Error(message)}
 if(a.version!==s.version)fail('Board changed. Review the latest numbers and try again.')
 const {points,shelters,item,qty,name}=a
 if(a.type==='claim'||a.type==='need'){
 if(!Number.isInteger(shelters)||!s.shelters[shelters]||![2,3].includes(item)||!Number.isInteger(qty)||qty<0||qty>9999)fail('Check the shelter, item and quantity.')
 if(a.type==='claim'){
 if(!Number.isInteger(points)||!s.points[points]||!qty||typeof name!=='string'||!name.trim()||name.length>50)fail('Enter a volunteer and a valid pickup.')
 if(qty>Math.min(available(s,'points',points,item),available(s,'shelters',shelters,item)))fail('Quantity exceeds available stock or unclaimed need.')
 s.runs.unshift({id:s.version+1,points,shelters,item,qty,name:name.trim(),status:'Claimed'})
 }else{
 s.shelters[shelters][item]=qty
 }
 }else{
 const r=s.runs.find(x=>x.id===a.id)
 if(!r||r.status==='Delivered')fail('Pickup no longer active.')
 const short=available(s,'shelters',r.shelters,r.item)<0
 if(a.type==='release'&&r.status==='Claimed'||a.type==='return'&&r.status==='In transit')s.runs.splice(s.runs.indexOf(r),1)
 else if(short)fail('Resolve excess reservations before continuing.')
 else if(a.type==='pickup'&&r.status==='Claimed')r.status='In transit'
 else if(a.type==='deliver'&&r.status==='In transit'){
 s.points[r.points][r.item]-=r.qty
 s.shelters[r.shelters][r.item]-=r.qty
 r.status='Delivered'
 }else fail('Invalid pickup action.')
 }
 s.version++
 return s
}
