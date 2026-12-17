const roster=require('./roster.json')
function leader(calls,now){
 return Object.entries(calls||{}).filter(([id,c])=>/^s([0-9]|1[0-9]|2[01])$/.test(id)&&roster[Number(id.slice(1))]&&c?.end>now)
  .map(([id,c])=>({...c,id,name:roster[Number(id.slice(1))]}))
  .sort((a,b)=>b.level-a.level||b.end-a.end||Number(a.id.slice(1))-Number(b.id.slice(1)))[0]
}
function escalation(before,after,now){
 const next=leader(after,now)
 return next && next.level>(leader(before,now)?.level||0)?next:null
}
function outgoing(call,subscriptions,now){
 const ttl=Math.min(60,Math.floor((call.end-now)/1000))
 if(ttl<1)return []
 const messages=new Map()
 for(const [uid,s] of Object.entries(subscriptions||{})){
  if(!s.token||s.desk===call.id||messages.has(s.token))continue
  messages.set(s.token,{uid,token:s.token,data:{name:call.name,end:String(call.end),level:String(call.level),...(call.officeMessage?{officeMessage:call.officeMessage}:{})},
   webpush:{headers:{TTL:String(ttl),Urgency:'high',Topic:'bullpen'}}})
 }
 return [...messages.values()]
}
module.exports={leader,escalation,outgoing}

