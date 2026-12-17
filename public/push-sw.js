// Display the call summary and the optional announcement text.
self.addEventListener('push',event=>{
 const payload=event.data?.json()
 const {name,level,end,officeMessage}=payload?.data||payload||{}
 if(!['1','2'].includes(String(level))||typeof name!=='string'||!Number.isFinite(Number(end)))return
 const important=Number(level)===2
 const time=new Date(Number(end)).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
 const title=important?'🔴 🚨 🤫 Silence please':'🟡 ⚠️ 🤫 Quiet voices'
 const body=name+' is on '+(important?'an important call':'a call')+' until '+time+'.'+(typeof officeMessage==='string'?' '+officeMessage.slice(0,120):'')
 event.waitUntil(self.registration.showNotification(title,{
  body,silent:true,tag:'bullpen-'+level,requireInteraction:true,
  actions:[{action:'dismiss',title:'Dismiss'}]
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 if(event.action==='dismiss')return
 event.waitUntil((async()=>{
  const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const office=tabs.find(c=>new URL(c.url).origin===self.location.origin)
  if(office)return office.focus()
  return self.clients.openWindow('/')
 })())
})
