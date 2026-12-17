const {onValueWritten}=require('firebase-functions/v2/database')
const {initializeApp}=require('firebase-admin/app')
const {getMessaging}=require('firebase-admin/messaging')
const {escalation,leader,outgoing}=require('./logic')
initializeApp()
exports.bullpenAlerts=onValueWritten({
 ref:'/office/calls',region:'us-central1',maxInstances:1,concurrency:1,retry:false,timeoutSeconds:60
},async event=>{
 const {before,after}=event.data
 const call=escalation(before.val(),after.val(),Date.now())
 if(!call||call.notifyOffice===false)return
 const root=after.ref.root
 const current=leader((await after.ref.get()).val(),Date.now())
 if(!current||current.id!==call.id||current.level!==call.level||current.end!==call.end||current.notifyOffice===false)return
 // Rate limit public requests and suppress duplicate function deliveries.
 const sent=await root.child('pushLast/'+call.level).transaction(last=>{
  const now=Date.now()
  if(last && (last.event===event.id||now-last.at<15000))return
  return {at:now,event:event.id}
 })
 if(!sent.committed)return
 const alias=(await root.child('office/profiles/'+call.id+'/name').get()).val()
 if(typeof alias==='string'&&alias.trim())call.name=alias.trim()
 const subscriptions=root.child('pushSubscribers')
 const subscribers=(await subscriptions.orderByChild('updated').limitToLast(100).once('value')).val()
 const jobs=outgoing({...call,officeMessage:current.officeMessage},subscribers,Date.now())
 if(!jobs.length)return
 const result=await getMessaging().sendEach(jobs.map(({uid,...message})=>message))
 await Promise.all(result.responses.map(async (r,i)=>{
  if(r.success)return
  const {uid,token}=jobs[i]
  if(['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(r.error.code)){
   await subscriptions.child(uid).transaction(s=>s?.token===token?null:undefined)
  }else console.warn('Push delivery failed',r.error.code)
 }))
})
