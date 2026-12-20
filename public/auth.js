const gate=document.querySelector('#gate'), form=gate.querySelector('form')
const cloud=!!window.CLIENT_ID
const labels={login:'Sign in',signup:'Create account',verify:'Verify email',forgot:'Forgot password',reset:'Reset password',resend:'Resend code'}
let mode,email='',pending=false
function show(step,message=''){
 mode=step
 const hasPass=['login','signup','reset'].includes(step)
 const hasCode=['verify','reset'].includes(step)
 form.innerHTML='<small>BLANKET RUN</small><h1>'+labels[step]+'</h1><p>Volunteer & administrator access</p>'+
 '<label>Email<input type="email" name="email" autocomplete="email" required></label>'+
 (hasCode?'<label>Verification code<input name="code" inputmode="numeric" autocomplete="one-time-code" required></label>':'')+
 (hasPass?'<label>'+(step==='reset'?'New password':'Password')+'<input type="password" name="pass" autocomplete="'+(step==='login'?'current-password':'new-password')+'" required minlength="10" maxlength="128"></label>':'')+
 (hasPass&&step!=='login'?'<p>Use 10+ characters with upper and lowercase letters, a number and a symbol.</p>':'')+
 '<p role="status"></p><button class="primary">'+(step==='forgot'||step==='resend'?'Send code':labels[step])+'</button><div>'+
 (step==='login'?['signup','forgot','verify']:step==='verify'?['login','resend']:['login']).map(x=>'<button type="button" data-step="'+x+'">'+labels[x]+'</button>').join('')+'</div>'+
 (!cloud?'<p class="local">Local demo · Find your latest code in local-inbox.txt in the project folder.</p>':'')
 form.elements.email.value=email
 form.querySelector('[role=status]').textContent=message
}
form.onclick=e=>{
 if(!pending&&e.target.dataset.step){email=form.elements.email.value;show(e.target.dataset.step)}
}
async function call(type,pass,code){
 const base={ClientId:window.CLIENT_ID,Username:email}
 const [op,payload]={
 login:['InitiateAuth',{ClientId:window.CLIENT_ID,AuthFlow:'USER_PASSWORD_AUTH',AuthParameters:{USERNAME:email,PASSWORD:pass}}],
 signup:['SignUp',{...base,Password:pass,UserAttributes:[{Name:'email',Value:email}]}],
 verify:['ConfirmSignUp',{...base,ConfirmationCode:code}],
 resend:['ResendConfirmationCode',base],
 forgot:['ForgotPassword',base],
 reset:['ConfirmForgotPassword',{...base,ConfirmationCode:code,Password:pass}],
 logout:['GlobalSignOut',{AccessToken:sessionStorage.access}]
 }[type]
 const res=await fetch(cloud?'https://cognito-idp.'+window.REGION+'.amazonaws.com/':'/auth',{
 method:'POST',headers:cloud?{'Content-Type':'application/x-amz-json-1.1','X-Amz-Target':'AWSCognitoIdentityProviderService.'+op}:{'Content-Type':'application/json',Authorization:'Bearer '+sessionStorage.token},
 body:JSON.stringify(cloud?payload:{type,email,pass,code})})
 const data=await res.json()
 if(!res.ok)throw Error(data.message||data.error||'Request failed')
 return data
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(pending)return
 pending=true
 const status=form.querySelector('[role=status]')
 status.textContent='Please wait…'
 const values=new FormData(form)
 email=values.get('email').trim().toLowerCase()
 try{
 const data=await call(mode,values.get('pass'),values.get('code')?.trim())
 if(mode==='login'){
 const token=cloud?data.AuthenticationResult?.IdToken:data.token
 if(!token)throw Error('Additional sign-in challenge required.')
 sessionStorage.token=token
 if(cloud)sessionStorage.access=data.AuthenticationResult.AccessToken
 location.reload()
 }else if(['verify','reset'].includes(mode))show('login','Success. Sign in to continue.')
 else show(mode==='forgot'?'reset':'verify',cloud?'Check your email for the code.':'Open local-inbox.txt for the code.')
 }catch(err){status.textContent=err.message}
 finally{pending=false}
}
document.querySelector('#logout').onclick=async()=>{
 const request=call('logout').catch(()=>{})
 sessionStorage.clear()
 document.body.classList.remove('signed')
 await Promise.race([request,new Promise(resolve=>setTimeout(resolve,1500))])
 location.reload()
}
if(sessionStorage.token)import('./app.js')
else show('login')
