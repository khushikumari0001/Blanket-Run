const $=s=>document.querySelector(s),dialog=$('dialog'),form=$('dialog form')
let s,page=0,version,busy=false
const items=['','','Blankets','Jackets']
const paths=['M3 9L12 3l9 6v12H3z M7 21V11h10v10M7 15h10','M12 21L3 12C-2 3 9 1 12 7C15 1 26 3 21 12Z','M2 17V5h12v12H7M14 9h4l4 5v3h-2M7 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0M20 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0','M20 4H6a3 3 0 0 0 0 6h12a3 3 0 0 1 0 6H4M20 8H6M4 12h12M4 20h16','M9 3l3 4 3-4 5 3 2 12h-4l-1-7v10H7V11l-1 7H2L4 6zM12 7v14']
function icon(i){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'}
function left(key,id,item){return s[key][id][item]-s.runs.reduce((n,r)=>n+(r.status!=='Delivered'&&r[key]===id&&r.item===item?r.qty:0),0)}
function total(k){return s[k].reduce((n,_,i)=>n+Math.max(0,left(k,i,2))+Math.max(0,left(k,i,3)),0)}
const button=(label,action,id=0)=>'<button data-action="'+action+'" data-id="'+id+'">'+label+'</button>'
function list(k,title,num){
 const shelter=k==='shelters'
 return '<article><div><h2>'+title+'</h2>'+(!page?button('View all →','page',num):'')+'</div>'+s[k].map(([name,address],i)=>'<div><div class="place"><strong style="font-size:15px;letter-spacing:0">'+name+'</strong><p>'+address+'</p></div>'+[2,3].map(t=>'<span class="count" title="'+items[t]+'"><span aria-label="'+items[t]+'">'+icon(t+1)+'<small>'+items[t]+'</small></span>'+Math.max(0,left(k,i,t))+'</span>').join('')+(shelter&&!s.admin?'':button(shelter?'Edit':'Claim',shelter?'need':'claim',i))+'</div>').join('')+'</article>'
}
function render(){
 const active=s.runs.filter(r=>r.status!=='Delivered')
 $('#stats').innerHTML=[['Available items',total('points')],['Unclaimed needs',total('shelters')],['Active pickups',active.length]].map(([label,n],i)=>'<aside><i>'+icon(i)+'</i><div>'+label+'<b>'+n+'</b></div></aside>').join('')
 $('#board').innerHTML=(!page||page===1?list('points','Collection points',1):'')+(!page||page===2?list('shelters','Shelter needs',2):'')+(!page||page===3?'<article class="wide"><div><h2>Pickups</h2></div>'+(s.runs.map(r=>{
 const claimed=r.status==='Claimed',done=r.status==='Delivered',short=!done&&left('shelters',r.shelters,r.item)<0
 return '<div><div class="place">'+s.points[r.points][0]+' → '+s.shelters[r.shelters][0]+'<p>'+r.qty+' '+items[r.item]+' · '+r.name.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</p>'+(short?'<p class="warn">Need reduced. Release or return excess bundles before delivery.</p>':'')+'</div><em>'+r.status+'</em>'+(done||(!r.mine&&!s.admin)?'':button(claimed?'Release':'Confirm returned',claimed?'release':'return',r.id)+(short?'':button(claimed?'Mark picked up':'Deliver',claimed?'pickup':'deliver',r.id)))+'</div>'
 }).join('')||'<p>No pickups yet. Claim a bundle to get started.</p>')+'</article>':'')
}
async function request(action){
 const headers={Authorization:'Bearer '+sessionStorage.token}
 const res=await fetch(window.API,action?{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(action)}:{headers,cache:'no-store'})
 if(res.status===401||res.status===403){sessionStorage.clear();location.reload();return}
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Could not save')
 if(!s||data.version>s.version){s=data;render();document.querySelector('#role').textContent=s.admin?'Admin':'Volunteer';document.body.classList.add('signed')}
 $('#sync').textContent='● Live'
}
async function refresh(){try{await request()}catch{$('#sync').textContent='Offline';if(!s)document.querySelector('#gate form').innerHTML='<p>Cannot load board. Check your connection.</p><button>Retry</button>'}}
refresh();setInterval(refresh,4000)
function navigate(i){
 page=i
 document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('on',i===j))
 $('main h1').textContent=['Delivery overview','Collection points','Shelter needs','Pickups'][page]
 window.scrollTo(0,0)
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>navigate(i))
async function save(a){
 if(busy)return
 busy=true
 try{await request(a);dialog.close();if(a.type==='claim')navigate(3)}
 catch(e){await refresh();if(dialog.open){$('#error').textContent=e.message+' Reopen to refresh.'}else alert(e.message)}
 finally{busy=false}
}
function openForm(type,id){
 if(!s)return alert('Waiting for the server.')
 version=s.version
 const claim=type==='claim'
 const select=(label,key,options,index)=>'<label>'+label+'<select name="'+key+'">'+options.map((v,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+v[0]+'</option>').join('')+'</select></label>'
 $('dialog h2').textContent=claim?'Claim pickup':'Edit shelter needs'
 $('#error').textContent=''
 $('#fields').innerHTML=(claim?select('Collection point','points',s.points,id):'')+select('Shelter','shelters',s.shelters,claim?0:id)+select('Item','item',[['Blankets'],['Jackets']],0)+'<p id="hint"></p><label>'+(claim?'Quantity':'Total still needed, including claimed items')+'<input type="number" name="qty" min="'+(claim?1:0)+'" max="9999" required></label>'+(claim?'<label>Volunteer name<input name="name" maxlength="50" required pattern=".*\\S.*"></label>':'')
 const f=form.elements
 function hint(){
 const t=+f.namedItem('item').value+2,h=+f.shelters.value,n=left('shelters',h,t)
 if(claim){
 const stock=left('points',+f.points.value,t)
 $('#hint').textContent=stock+' available · '+Math.max(0,n)+' unclaimed at shelter'
 f.qty.max=Math.min(stock,n);f.qty.value=n>0&&stock?1:''
 }else{
 f.qty.value=s.shelters[h][t]
 $('#hint').textContent=(s.shelters[h][t]-n)+' already reserved'
 }
 }
 form.onchange=e=>{if(e.target.tagName==='SELECT')hint()}
 hint()
 form.onsubmit=e=>{
 e.preventDefault()
 save({type,version,points:claim?+f.points.value:0,shelters:+f.shelters.value,item:+f.namedItem('item').value+2,qty:+f.qty.value,name:claim?f.namedItem('name').value:''})
 }
 dialog.showModal()
}
$('#close').onclick=()=>dialog.close()
$('#new').onclick=()=>openForm('claim',0)
$('#board').onclick=e=>{
 const {action:type,id}=e.target.dataset
 if(!type)return
 if(type==='page')navigate(+id)
 else if(['claim','need'].includes(type))openForm(type,+id)
 else if(confirm('Confirm '+e.target.textContent.toLowerCase()+'?'))save({type,id:+id,version:s.version})
}



