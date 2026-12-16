for(const k of Object.keys(process.env)) if(/^(https?|wss?|all)_proxy$/i.test(k))delete process.env[k]
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing'
import {readFileSync} from 'node:fs'
const t=await initializeTestEnvironment({projectId:'demo-bullpen',database:{rules:readFileSync('database.rules.json','utf8')}})
const a=t.authenticatedContext('a').database(), b=t.authenticatedContext('b').database(),pass='a'.repeat(48)
try {
await t.clearDatabase()
await t.withSecurityRulesDisabled(c=>c.database().ref('passes/'+pass).set('s15'))
await assertFails(t.unauthenticatedContext().database().ref('room').once('value'))
await assertFails(b.ref('room').once('value'))
await assertFails(b.ref('members/b').set('f'.repeat(48)))
await assertFails(a.ref('members/b').set(pass))
await assertSucceeds(a.ref('members/a').set(pass))
await assertFails(a.ref('passes').once('value'))
const call={level:1,end:Date.now()+900000}
const mine=a.ref('room/calls/s15')
await assertSucceeds(mine.set(call))
await assertSucceeds(mine.set({...call,note:'Recording a voiceover'}))
await assertFails(mine.set({...call,note:'x'.repeat(161)}))
const profile = {name:'Nolan',icon:'video',photo:'data:image/jpeg;base64,YQ=='}
await assertSucceeds(a.ref('room/profiles/s15').set(profile))
await assertFails(a.ref('room/profiles/s16').set(profile))
await assertFails(a.ref('room/profiles/s15').set({...profile,photo:'data:image/svg+xml;base64,YQ=='}))
await assertSucceeds(b.ref('members/b').set(pass))
await assertSucceeds(b.ref('room').once('value'))
await assertFails(a.ref('room/calls/s16').set(call))
for(const bad of [{level:3},{title:'x'},{end:1},{end:Date.now()+9000000}])await assertFails(mine.set({...call,...bad}))
await assertSucceeds(mine.remove())
await t.withSecurityRulesDisabled(c=>c.database().ref('passes/'+pass).remove())
await assertFails(mine.set(call))
console.log('Rules tests passed')
}finally{await t.cleanup()}
