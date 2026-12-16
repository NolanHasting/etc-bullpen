import {getMessaging,getToken,deleteToken,isSupported} from 'firebase/messaging'
import {ref,onValue,set,serverTimestamp} from 'firebase/database'

export function pushControls(button,tip,desk,toast){
 let messaging,serviceWorker,subscription,key,token,changing=false
 let reason='Checking browser support…'
 const ready=()=>!!(messaging&&key&&serviceWorker)
 const enabled=()=>ready()&&localStorage.bullpenPush==='on'&&Notification.permission==='granted'
 function update(){
  button.disabled=changing
  button.textContent=changing?'Updating alerts…':enabled()?'Turn off closed tab alerts':'Enable closed tab alerts'
  tip.textContent=enabled()?'Closed tab alerts are on for this browser.':
   ready()?'Use the header button to receive alerts after closing this tab.':reason
  document.getElementById('bell').hidden=enabled()
 }
 async function sync(){
  if(!token)return
  const i=desk()
  await set(subscription,{token,desk:i==null?'none':'s'+i,updated:serverTimestamp()})
 }
 async function enable(restore=false){
  changing=true
  update()
  try{
   if(Notification.permission!=='granted'&&
    (restore||await Notification.requestPermission()!=='granted')){
    toast('Closed tab alerts are off. Allow notifications for this site in browser settings.')
    return
   }
   token=await getToken(messaging,{vapidKey:key,serviceWorkerRegistration:serviceWorker})
   if(!token)throw Error()
   await sync()
   localStorage.bullpenPush='on'
   if(!restore)toast('Closed tab alerts enabled. You can close this tab.')
  }catch{
   token=null
   localStorage.removeItem('bullpenPush')
   toast('Closed tab alerts could not be registered. Check your browser permissions and connection.')
  }finally{changing=false;update()}
 }
 async function disable(){
  changing=true
  update()
  try{
   await set(subscription,null)
   token=null
   localStorage.removeItem('bullpenPush')
   await deleteToken(messaging).catch(()=>{})
   toast('Closed tab alerts are off.')
  }catch{toast('Could not turn off push. Please reconnect and try again.')}
  finally{changing=false;update()}
 }
 button.onclick=()=>{
  if(!ready())return toast(reason)
  return enabled()?disable():enable()
 }
 window.addEventListener('storage',e=>{if(e.key==='bullpenPush')update()})
 function unavailable(message='Could not connect to Web Push. Refresh to retry.'){
  reason=message
  messaging=null
  update()
 }
 return {
  active:enabled,
  unavailable,
  deskChanged:()=>{if(enabled())sync().catch(()=>toast('Reconnect to update alert preferences.'))},
  async start(app,db,user){
   if(!await isSupported())return unavailable('Web Push is unavailable in this browser. On iPhone, add The Bullpen to your Home Screen and open it there.')
   subscription=ref(db,'pushSubscribers/'+user.uid)
   onValue(ref(db,'pushKey'),async snap=>{
    key=snap.val()
    if(typeof key!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(key))return unavailable()
    try{
     await navigator.serviceWorker.register('/push-sw.js')
     serviceWorker=await navigator.serviceWorker.ready
     messaging=getMessaging(app)
     if(enabled())await enable(true)
     update()
    }catch{unavailable()}
   },()=>unavailable())
  }
 }
}
