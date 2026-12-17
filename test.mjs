for(const k of Object.keys(process.env)) if(/^(https?|wss?|all)_proxy$/i.test(k))delete process.env[k]
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const seats=JSON.parse(readFileSync('roster.json'))
assert.equal(seats.length,29)
const t=await initializeTestEnvironment({projectId:'demo-bullpen',database:{rules:readFileSync('database.rules.json','utf8')}})
const a=t.authenticatedContext('a').database(), b=t.authenticatedContext('b').database()
try {
await t.clearDatabase()
await assertFails(t.unauthenticatedContext().database().ref('office').once('value'))
for(const path of ['room','members','passes'])await assertFails(a.ref(path).once('value'))
const intercom=a.ref('intercom')
const announcement={text:'Lunch is ready',sender:'Nolan',requestedAt:Date.now(),sentAt:{'.sv':'timestamp'}}
await assertFails(t.unauthenticatedContext().database().ref('intercom').set(announcement))
await assertFails(t.unauthenticatedContext().database().ref('intercom').once('value'))
for(const invalid of [{sender:null},{sender:' '},{sender:'x'.repeat(33)},{text:' '},{text:'x'.repeat(121)},{requestedAt:1},{sentAt:1},{volume:100}]){
 await assertFails(intercom.set({...announcement,...invalid}))
}
await assertSucceeds(intercom.set({...announcement,requestedAt:Date.now()}))
assert.equal((await b.ref('intercom/text').once('value')).val(),announcement.text)
await assertFails(b.ref('intercom').set({...announcement,text:'Again'}))
await assertFails(intercom.remove())
const call={level:1,end:Date.now()+900000,note:'Recording a voiceover'}
for(let i=22;i<=28;i++){
 await assertFails(a.ref('office/calls/s'+i).set(call))
 await assertSucceeds(a.ref('office/statuses/s'+i).set({state:'busy',end:call.end}))
}
const table=a.ref("office/videoMeetingEnd")
await assertSucceeds(table.set(call.end))
await assertFails(table.set(1))
await assertFails(table.set(Date.now()+30000000))
await assertSucceeds(b.ref("office/videoMeetingEnd").remove())
const mine=a.ref('office/calls/s15')
await assertSucceeds(mine.set(call))
assert.deepEqual((await b.ref('office/calls/s15').once('value')).val(),call)
await assertSucceeds(mine.set({...call,announceOnSpeaker:false}))
assert.equal((await b.ref('office/calls/s15/announceOnSpeaker').once('value')).val(),false)
await assertFails(mine.set({...call,announceOnSpeaker:'false'}))
await assertSucceeds(mine.set({...call,announceOnSpeaker:true}))
await assertFails(a.ref('office/calls/s29').set(call))
await assertFails(a.ref('office/calls/foo').set(call))
await assertFails(a.ref('office/roster').set(seats))
for(const bad of [{level:3},{note:'x'.repeat(161)},{title:'x'},{end:1},{end:Date.now()+30000000}])await assertFails(mine.set({...call,...bad}))
const profile = {icon:'video',photo:'data:image/jpeg;base64,YQ=='}
await assertSucceeds(a.ref('office/profiles/s21').set(profile))
await assertSucceeds(a.ref('office/profiles/s21').set({...profile,name:'Test'}))
await assertFails(a.ref('office/profiles/s21').set({...profile,name:'a'.repeat(33)}))
await assertFails(a.ref('office/profiles/s21').set({...profile,name:' '}))
const sub={token:'t'.repeat(80),desk:'s15',updated:{'.sv':'timestamp'}}
const reg=a.ref('pushSubscribers/a')
await assertSucceeds(reg.set(sub))
await assertFails(reg.once('value'))
await assertFails(b.ref('pushSubscribers').once('value'))
await assertFails(b.ref('pushSubscribers/a').set(sub))
await assertFails(reg.set({...sub,desk:'s29'}))
await assertFails(a.ref('pushKey').set('test'))
await assertSucceeds(reg.remove())
await assertFails(a.ref('office/profiles/s21').set({...profile,photo:'data:image/svg+xml;base64,YQ=='}))
await assertSucceeds(b.ref('office/calls/s15').remove())
const status=a.ref('office/statuses/s15')
await assertSucceeds(status.set({state:'focus',end:Date.now()+28800000}))
await assertFails(status.set({state:'invalid',end:call.end}))
await assertFails(status.set({state:'away',end:1}))
await assertSucceeds(status.remove())
const avatar=a.ref('office/profiles/s5')
await assertSucceeds(avatar.set({icon:'star',animal:'Frog',color:'Mint',face:'Wink'}))
for(const field of ['animal','color','face'])await assertFails(avatar.set({icon:'star',[field]:'invalid'}))
await assertSucceeds(mine.set({...call,end:Date.now()+28800000}))
await assertSucceeds(mine.remove())
console.log('Rules tests passed')
}finally{await t.cleanup()}

