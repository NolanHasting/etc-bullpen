import {pushControls} from './push.js'
import {portrait,defaults,createEditor} from './avatar.js'
import {initializeApp} from 'firebase/app'
import {getAuth,signInAnonymously,connectAuthEmulator} from 'firebase/auth'
import {getDatabase,ref,set,onValue,connectDatabaseEmulator,runTransaction} from 'firebase/database'
import seats from './roster.json'
import {office} from './office.js'
const $=id=>document.getElementById(id)
const local=location.hostname==='127.0.0.1'&&location.search==='?emulator'
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
let db,auth,me,roster=seats,connected=false,data={},offset=0,previous=null,duration=30,busy=false,timeout
const now=()=>Date.now()+offset
const levels=['All clear','Quiet voices','Silence please','Reconnecting']
const palette=[['#d5f6e7','#13583f','#95d9ba','#249863'],['#fff0c4','#793f00','#efca6f','#ec9a11'],['#ffe3e8','#971f38','#f6acb7','#cf3049'],['#edf2f7','#40556b','#c3cfda','#677c93']]
const desks=office($('floor'),inspect)
const stamp=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
function toast(s){clearTimeout(timeout);$('toast').hidden=false;$('toast').textContent=s;timeout=setTimeout(()=>$('toast').hidden=true,4800)}
function current(i){const c=data['s'+i];return c?.end>now()?c:null}
const text=c=>c?levels[c.level]+' until '+stamp(c.end):'No active request'
const accessories = {
 default: 'Original character', gator: '🐊 Gator', video: '🎬 Clapperboard',
 design: '🎨 Paint palette', web: '💻 Laptop', learning: '📚 Books',
 comms: '✏️ Pencil', plant: '🪴 Plant', coffee: '☕ Coffee', star: '⭐ Star'
}
let profiles = {}
const profileFor = i => profiles['s' + i] || {}
const nameFor = i => profileFor(i).name?.trim() || roster[i]
// Default accessories reflect the ETC team directory.
const role = new Map(Object.entries({
 comms: 'Alaisa Aliyah Emily Kevin Moxy', video: 'Ash Erin Ian Nolan',
 web: 'Hari Jon Joshita Rachel Sai', design: 'Kayla Scarlett Ty',
 learning: 'Dom Taylor', gator: 'Jason Michael Vaishnavi'
}).flatMap(([icon,names])=>names.split(' ').map(name=>[name,icon])))
const push=pushControls($('push'),$('tip'),()=>me,toast)
const edit=createEditor(accessories,role,nameFor,profileFor,async profile=>{
 if(!connected)throw Error()
 return set(ref(db,'office/profiles/s'+me),profile)
})
$('customize').onclick=()=>edit(me)
let statuses={}
const states={working:'Working',focus:'Focusing',busy:'Busy',away:'Away',lunch:'At lunch'}
const stateFor=i=>statuses['s'+i]?.end>now()?statuses['s'+i].state:'working'
const summary=i=>stateFor(i)==='working'?'Working':states[stateFor(i)]+' until '+stamp(statuses['s'+i].end)
for(const [value,name] of Object.entries(states))$('state').add(new Option(name,value))
$('state').onchange=()=>{
 $('status-time').hidden=$('status-minutes').disabled=$('state').value==='working'
}
$('edit-status').onclick=()=>{
 $('state').value=stateFor(me)
 $('status-minutes').value=30
 $('state').onchange()
 $('status-panel').showModal()
}
$('cancel-status').onclick=()=>$('status-panel').close()
$('status-form').onsubmit=async e=>{
 e.preventDefault()
 const state=$('state').value
 const value=state==='working'?null:{state,end:now()+$('status-minutes').valueAsNumber*60000}
 $('status-panel').close()
 try{await set(ref(db,'office/statuses/s'+me),value)}
 catch{toast('Could not save status. Please try again.')}
}
function selectDesk(i){
 if(busy)return
 me=i
 push.deskChanged()
 localStorage.bullpenDesk=String(i)
 $('call-note').value=''
 $('board').classList.remove('joining')
 $('hint').textContent='Select a teammate for call details. Headsets indicate active calls.'
 $('scroll').scrollLeft=desks[me].offsetLeft-$('scroll').clientWidth/2
 draw()
}
let inspecting
function inspect(i) {
 if(me==null)return selectDesk(i)
 inspecting=i
 const call = current(i)
 $('person').textContent = nameFor(i)
 $('details').textContent = connected ? [summary(i),text(call), call?.note].filter(Boolean).join('\n') : 'Waiting for connection'
 $('info').showModal()
}

function alerts(){return 'Notification'in window&&Notification.permission==='granted'&&localStorage.alerts==='yes'}
function label(){$('bell').textContent=alerts()?'Turn off open-tab alerts':'Enable open-tab alerts only'}
function notify(title,body){try{new Notification(title,{body,tag:'bullpen',silent:true})}catch{toast('Desktop alerts unavailable in this browser.')}}
$('bell').onclick=async()=>{
 if(alerts()){localStorage.alerts='no';label();return}
 try{if(await Notification.requestPermission()!=='granted')throw Error()
 localStorage.alerts='yes';label();toast('Open-tab alerts only. For closed tab alerts, use the header button.')}
 catch{toast('Allow notifications in your desktop browser’s site settings.')}
}
let pickerNames=''
function draw(){
 const names=roster.map((_,i)=>nameFor(i))
 if(JSON.stringify(names)!==pickerNames){
  pickerNames=JSON.stringify(names)
  $('picker').replaceChildren(new Option('Choose your name',''))
  names.map((name,i)=>({name,i})).sort((a,b)=>a.name.localeCompare(b.name)).forEach(({name,i})=>{
   const repeated=names.indexOf(name)!==names.lastIndexOf(name)
   $('picker').add(new Option(name+(repeated?' · Desk '+(i+1):''),i))
  })
  if($('info').open)$('person').textContent=nameFor(inspecting)
 }
 const calls=roster.map((name,i)=>({...current(i),i,name:nameFor(i)})).filter(c=>c.level).sort((a,b)=>b.level-a.level||b.end-a.end)
 const lead=calls[0],level=connected?lead?.level||0:3
 const mine=current(me)
 const [bg,ink,edge,color]=palette[level]
 for(const [key,v] of Object.entries({bg,ink,edge}))$('banner').style.setProperty('--'+key,v)
 const face=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 90"><g stroke="#153e42" stroke-width="3"><path fill="#66cb96" d="M12 54Q12 18 30 25Q45 -4 60 23Q78 -3 85 33Q99 32 101 53L95 69Q55 91 17 67Z"/><path d="M16 56Q56 66 99 49Q105 86 42 79Q10 77 16 56" fill="#fff5ce"/><path d="M26 59l6 10 6-8M75 56l8 10 4-13" fill="white"/><path d="M43 28v6M71 26v6M24 46h1M39 45h1" stroke-width="6" stroke-linecap="round"/></g><circle cx="94" cy="17" r="12" fill="${color}" stroke="white" stroke-width="3"/></svg>`
 $('face').innerHTML=face
 $('fav').href='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="'+color+'"/></svg>')
 $('level').textContent=levels[level];document.title=levels[level]+' · The Bullpen'
 $('desc').textContent=!connected?'Room status unavailable':lead?'Until '+stamp(lead.end)+' · '+calls.length+' active call'+(calls.length===1?'':'s'):'Normal conversation is fine.'
 $('sync').textContent=connected?'ETC · Live':'Offline'
 if(connected&&previous!==null&&level>previous&&lead.i!==me&&alerts()&&!push.active()){
  const call=level===2?'an important call':'a call'
  notify(levels[level],`${lead.name} is on ${call} until ${stamp(lead.end)}.`)
 }
 previous=connected?level:null
 $('calls').replaceChildren()
 if(!calls.length||!connected)$('calls').textContent=connected?'No calls right now.':'Waiting for updates…'
 if(connected)for(let c of calls){let btn=document.createElement('button');btn.textContent=c.name+' · '+levels[c.level]+' · '+Math.ceil((c.end-now())/60000)+'m';if(c.note){const note=document.createElement('small');note.textContent=c.note;btn.append(note)}btn.onclick=()=>inspect(c.i);$('calls').append(btn)}
 desks.forEach((b,i)=>{
 let c=current(i),name=nameFor(i)
 const profile=profileFor(i)
 const look={...defaults(i),...profile}
 const art=b.querySelector('.portrait')
 const key=JSON.stringify(look)
 if(art.dataset.key!==key){art.innerHTML=portrait(look);art.dataset.key=key}
 const accessory=profile.icon||role.get(roster[i])
 b.querySelector('.desk-accessory').textContent=accessory&&accessory!=='default'?accessories[accessory].split(' ')[0]:''
 b.dataset.state=connected?stateFor(i):''
 b.dataset.l=connected?c?.level||0:0;b.classList.toggle('you',i===me)
 b.lastChild.textContent=name

 b.title=name+' · '+(connected?(c?text(c):summary(i)):'Unknown');b.setAttribute('aria-label',b.title)
 })
 if(me==null)return
 $('hello').textContent='Hello, '+nameFor(me)+'!'
 $('current-status').textContent=connected?(mine?'On a call · '+text(mine)+' · '+summary(me):summary(me)):'Offline'
 $('edit-status').disabled=!connected
 $('who').textContent='Desk '+(me+1)
 $('new').hidden=!!mine;$('active').hidden=!mine
 $('my').textContent=[text(mine),mine?.note].filter(Boolean).join('\n');$('swap').textContent=mine?.level===1?'Switch to silence':'Switch to quiet voices'
 for(let id of ['quiet','silent','swap','extra','end'])$(id).disabled=busy||!connected
 $('extra').disabled||=mine?.end>now()+28200000
}
async function change(op){
 if(busy||!connected||me==null)return
 if(typeof op==='number'&&duration===null&&!$('minutes').reportValidity())return
 const minutes=duration??$('minutes').valueAsNumber
 busy=true;draw()
 const key='s'+me
 const note=$('call-note').value.trim()
 const update=c=>{
 if(typeof op==='number')return {level:op,end:now()+minutes*60000,...(note ? {note} : {})}
 if(!c||c.end<=now())return
 if(op==='end')return null
 if(op==='swap')return {...c,level:3-c.level}
 if(c.end<=now()+28200000)return {...c,end:c.end+600000}
 }
 try{
 if(!(await runTransaction(ref(db,'office/calls/'+key),update,{applyLocally:false})).committed)toast('Request changed. Check the current time.')
 else if(typeof op==='number')$('call-note').value=''
 }catch{toast('Could not save your request. Try again when connected.')}
 finally{busy=false;draw()}
}
for(let id of ['extra','swap','end'])$(id).onclick=()=>change(id)
$('quiet').onclick=()=>change(1);$('silent').onclick=()=>change(2)
for(let m of [15,30,45,60,null]){
 const btn=document.createElement('button');btn.textContent=m?m+' min':'Custom';btn.setAttribute('aria-pressed',duration===m)
 btn.onclick=()=>{duration=m;$('custom-time').hidden=m!==null;if(m===null)$('minutes').focus();for(let b of $('times').children)b.setAttribute('aria-pressed',b===btn)}
 $('times').append(btn)
}
$('wall').onclick=()=>document.body.classList.add('wall')
$('exit').onclick=()=>document.body.classList.remove('wall')
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('exit').click()})
$('leave').onclick=()=>{
 if(busy)return
 delete localStorage.bullpenDesk
 me=null
 push.deskChanged()
 $('call-note').value=''
 $('board').classList.add('joining')
 $('hint').textContent='Choose your name to manage your desk.'
 draw()
}
$('picker').onchange=()=>{
 if($('picker').value!=='')selectDesk(Number($('picker').value))
 $('picker').value=''
}
$('wall').hidden=$('bell').hidden=false
label()
if(/^([0-9]|1[0-9]|2[01])$/.test(localStorage.bullpenDesk))selectDesk(Number(localStorage.bullpenDesk))
else draw()
let signature=''
function tick(){
 const key=JSON.stringify([...Object.values(data),...Object.values(statuses)].map(c=>c&&Math.max(0,Math.ceil((c.end-now())/60000))))
 if(signature!==key){draw();signature=key}
}
setInterval(tick,1000)
document.addEventListener('visibilitychange',tick)
function lock(){
 connected=false
 draw()
 $('desc').textContent='Unable to connect to the office. Refresh to retry.'
}
async function start(){
 const config=local?{projectId:'demo-bullpen',apiKey:'demo',databaseURL:'https://demo-bullpen-default-rtdb.firebaseio.com'}:await (await fetch('/__/firebase/init.json')).json()
 const app=initializeApp(config)
 auth=getAuth(app);db=getDatabase(app)
 if(local){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectDatabaseEmulator(db,'127.0.0.1',9000)}
 await auth.authStateReady()
 if(!auth.currentUser)await signInAnonymously(auth)
 if(!local)push.start(app,db,auth.currentUser).catch(()=>push.unavailable())
 let online=false,loaded=false
 onValue(ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0)
 onValue(ref(db,'.info/connected'),s=>{online=s.val();connected=online&&loaded;draw()})
 onValue(ref(db,'office'),s=>{
  const room=s.val()||{}
  profiles=room.profiles||{}
  statuses=room.statuses||{}
  data=room.calls||{}
  loaded=true
  connected=online
  draw()
 },lock)
}
start().catch(()=>{push.unavailable();lock()})
