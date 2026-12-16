const {escalation,outgoing}=require('./functions/logic')
const assert=require('node:assert/strict')
const vm=require('node:vm')
assert.deepEqual(require('./functions/roster.json'),require('./roster.json'))
const now=Date.now()
const regular={s15:{level:1,end:now+600000,note:'Do not include'}}
const important={...regular,s16:{level:2,end:now+60000,note:'Do not include'}}
assert.equal(escalation(regular,regular,now),null)
assert.equal(escalation(important,regular,now),null)
const listeners={},shown=[]
vm.runInNewContext(require('node:fs').readFileSync('public/push-sw.js','utf8'),{self:{
 addEventListener:(name,fn)=>listeners[name]=fn,
 registration:{showNotification:(title,opts)=>shown.push({title,...opts})}
}})
for(const call of [escalation(null,regular,now),escalation(regular,important,now)]){
 const jobs=outgoing(call,{a:{desk:call.id,token:'mine'},b:{desk:'s4',token:'other'},c:{desk:'s5',token:'other'}},now)
 assert.equal(jobs.length,1)
 assert.equal(jobs[0].token,'other')
 assert(!JSON.stringify(jobs).includes('Do not include'))
 listeners.push({data:{json:()=>jobs[0]},waitUntil(){}})
}
assert.match(shown[0].body,/^Nolan is on a call until /)
assert.match(shown[1].body,/^Erin is on an important call until /)
console.log('Push selection and worker checks passed')
