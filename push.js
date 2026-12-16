import {getMessaging,getToken,deleteToken,isSupported} from 'firebase/messaging'
import {ref,onValue,set,serverTimestamp} from 'firebase/database'

export function pushControls(button,tip,desk,toast){
 let messaging,serviceWorker,subscription,key,token,changing=false
 const enabled=()=>localStorage.bullpenPush==='on' && Notification.permission==='granted'
 const update=()=>{
  button.hidden=!(messaging&&key&&serviceWorker)
  button.textContent=enabled()?'Turn off closed tab alerts':'Enable closed tab alerts'
  button.disabled=changing
  tip.textContent=enabled()?'Closed tab alerts are on for this browser.':
   button.hidden?'Keep this tab open for alerts when the room needs to get quieter.':'Tab alerts need an open tab. Closed tab alerts also work after you leave this page.'
 }
 async function sync(){
  if(!token||!enabled())return
  const i=desk()
  await set(subscription,{token,desk:i==null?'none':'s'+i,updated:serverTimestamp()})
 }
 async function enable(){
  changing=true
  update()
  try{
   if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')throw Error()
   token=await getToken(messaging,{vapidKey:key,serviceWorkerRegistration:serviceWorker})
   if(!token)throw Error()
   localStorage.bullpenPush='on'
   await sync()
  }catch{
   localStorage.removeItem('bullpenPush')
   toast('Could not enable closed tab alerts. Check browser permissions and try again.')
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
  }catch{toast('Could not turn off push. Please reconnect and try again.')}
  finally{changing=false;update()}
 }
 button.onclick=()=>enabled()?disable():enable()
 window.addEventListener('storage',e=>{if(e.key==='bullpenPush')update()})
 return {
  active:()=>!!messaging&&enabled(),
  deskChanged:()=>sync().catch(()=>toast('Reconnect to update alert preferences.')),
  async start(app,db,user){
   if(!await isSupported())return
   subscription=ref(db,'pushSubscribers/'+user.uid)
   onValue(ref(db,'pushKey'),async snap=>{
    key=snap.val()
    if(typeof key!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(key)){key=null;update();return}
    try{
     await navigator.serviceWorker.register('/push-sw.js')
     serviceWorker=await navigator.serviceWorker.ready
     messaging=getMessaging(app)
     if(enabled())await enable()
     update()
    }catch{update()}
   })
  }
 }
}
