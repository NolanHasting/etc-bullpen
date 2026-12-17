import {pushControls} from './push.js'
import {portrait,defaults,createEditor} from './avatar.js'
import {initializeApp} from 'firebase/app'
import {getAuth,signInAnonymously,connectAuthEmulator} from 'firebase/auth'
import {getDatabase,ref,set,onValue,connectDatabaseEmulator,runTransaction,serverTimestamp} from 'firebase/database'
import seats from './roster.json'
import {office,videoRoom} from './office.js'
const $=id=>document.getElementById(id)
const local=location.hostname==='127.0.0.1'&&location.search==='?emulator'
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
let db,auth,me,roster=seats,connected=false,data={},offset=0,previous=null,duration=30,busy=false,timeout
const now=()=>Date.now()+offset
const levels=['All clear','Quiet voices','Silence please','Reconnecting']
const palette=[['#d5f6e7','#13583f','#95d9ba','#249863'],['#fff0c4','#793f00','#efca6f','#ec9a11'],['#ffe3e8','#971f38','#f6acb7','#cf3049'],['#edf2f7','#40556b','#c3cfda','#677c93']]
const desks=office($('floor'),inspect).concat(videoRoom($('library'),inspect))
const table=document.createElement('button')
table.id='room-table'
$('library').append(table)
let meetingEnd=0, editingEnd=0
table.onclick=()=>{
 editingEnd=meetingEnd>now()?meetingEnd:0
 $('booking-description').textContent=editingEnd?'Meeting until '+stamp(editingEnd)+'. End it for everyone?':'Mark the entire Video Room as in a meeting. Personal statuses stay the same.'
 $('length-label').hidden=$('length-input').disabled=!!editingEnd
 $('save-booking').textContent=editingEnd?'End meeting':'Start meeting'
 $('booking').showModal()
}
$('cancel-booking').onclick=()=>$('booking').close()
$('booking-form').onsubmit=async e=>{
 e.preventDefault()
 if(!connected)return toast('Reconnect to change the meeting.')
 const end=editingEnd?null:now()+$('length-input').valueAsNumber*60000
 $('booking').close()
 try{
  const result=await runTransaction(ref(db,'office/videoMeetingEnd'),old=>{
   if((old>now()?old:0)!==editingEnd)return
   return end
  },{applyLocally:false})
  if(!result.committed)toast('The meeting changed. Check the table again.')
 }catch{toast('Could not update the Video Room.')}
}
const stamp=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
function toast(s){clearTimeout(timeout);$('toast').hidden=false;$('toast').textContent=s;timeout=setTimeout(()=>$('toast').hidden=true,4800)}
function current(i){if(i>=22)return null;const c=data['s'+i];return c?.end>now()?c:null}
const text=c=>c?levels[c.level]+' until '+stamp(c.end):'No active request'
const accessories = {
 default: 'Original character', gator: '🐊 Gator', video: '🎬 Clapperboard',
 design: '🎨 Paint palette', web: '💻 Laptop', learning: '📚 Books',
 comms: '✏️ Pencil', plant: '🪴 Plant', coffee: '☕ Coffee', star: '⭐ Star'
}
let profiles = {}
const profileFor = i => profiles['s' + i] || {}
const nameFor = i => {
 const name=profileFor(i).name?.trim()
 return i===2 && name==='Student'?roster[i]:name||roster[i]
}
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
let video=false
function showRoom(next){
 video=next
 $('panels').classList.toggle('video',video)
 $('scroll').toggleAttribute('inert',video)
 $('video-scroll').toggleAttribute('inert',!video)
 $('toggle-room').setAttribute('aria-expanded',String(video))
 $('room-name').textContent=video?'Video Room':'The Bullpen'
 $('direction').textContent=video?'←':'→'
 $('availability').hidden=!video
 draw()
}
$('toggle-room').onclick=()=>showRoom(!video)
function selectDesk(i){
 if(busy)return
 me=i
 push.deskChanged()
 localStorage.bullpenDesk=String(i)
 $('call-note').value=''
 $('board').classList.remove('joining')
 $('hint').textContent='Select a teammate for call details. Headsets indicate active calls.'
 showRoom(i>=22)
 const pane=desks[me].parentElement.parentElement
 pane.scrollLeft=desks[me].offsetLeft-pane.clientWidth/2+desks[me].offsetWidth/2
 draw()
}
let inspecting
function inspect(i) {
 if(me==null)return selectDesk(i)
 inspecting=i
 const call = current(i)
 $('person').textContent = nameFor(i)
 $('details').textContent = connected ? [summary(i),i>=22?'Video Room':text(call), call?.note].filter(Boolean).join('\n') : 'Waiting for connection'
 $('info').showModal()
}

function alerts(){return 'Notification'in window&&Notification.permission==='granted'&&localStorage.alerts==='yes'}
function label(){$('bell').textContent=alerts()?'Turn off open-tab alerts':'Enable open-tab alerts only'}
function notify(level,body){
 const emoji=level===2?'🔴 🚨 🤫':'🟡 ⚠️ 🤫'
 try{
  new Notification(emoji+' '+levels[level],{body,tag:'bullpen-'+level,silent:true,requireInteraction:true})
 }catch{toast('Desktop alerts unavailable in this browser.')}
}
$('bell').onclick=async()=>{
 if(alerts()){localStorage.alerts='no';label();return}
 try{if(await Notification.requestPermission()!=='granted')throw Error()
 localStorage.alerts='yes';label();toast('Open-tab alerts only. For closed tab alerts, use the header button.')}
 catch{toast('Allow notifications in your desktop browser’s site settings.')}
}
let pickerNames=''
$('intercom-news').hidden=localStorage.intercomNewsSeen==='yes'
$('dismiss-news').onclick=()=>{
 $('intercom-news').hidden=true
 localStorage.intercomNewsSeen='yes'
}
let intercomBusy=false
const intercom=$('intercom')
const message=$('intercom-message')
function senderName(){
 const desk=me??($('sender').value===''?null:Number($('sender').value))
 return desk==null?'':nameFor(desk).replace(/\s+/g,' ').trim().slice(0,32)
}
function updateIntercom(){
 const text=message.value.trim()
 $('open-intercom').disabled=!connected
 $('sender').disabled=intercomBusy||me!=null
 $('sender-preview').hidden=me==null
 $('sender-choice').hidden=me!=null
 if(me!=null)$('sender-preview').textContent='Announcement from '+senderName()
 $('announce').disabled=intercomBusy||!connected||!text||!senderName()
 $('counter').textContent=message.value.length+' / 120'
 $('cancel-intercom').disabled=intercomBusy
 message.disabled=intercomBusy
}
$('sender').onchange=updateIntercom
$('open-intercom').onclick=()=>{
 if(me==null)$('sender').replaceChildren(...Array.from($('picker').options,o=>new Option(o.text,o.value)))
 $('intercom-status').textContent=''
 updateIntercom()
 intercom.showModal()
 if(me==null)$('sender').focus()
 else message.focus()
}
$('cancel-intercom').onclick=()=>intercom.close()
intercom.oncancel=event=>{if(intercomBusy)event.preventDefault()}
intercom.onclose=()=>{message.value=''}
message.oninput=updateIntercom
$('intercom-form').onsubmit=async event=>{
 event.preventDefault()
 const text=message.value.trim().replace(/\s+/g,' ')
 const sender=senderName()
 if(intercomBusy||!connected||!sender||!text||text.length>120)return
 intercomBusy=true
 updateIntercom()
 $('intercom-status').textContent='Sending…'
 try{
  // Expire queued writes on the server if the connection drops during submission.
  await set(ref(db,'intercom'),{text,sender,requestedAt:now(),sentAt:serverTimestamp()})
  intercom.close()
  toast('Sent to the office intercom.')
 }catch{
  $('intercom-status').textContent='Couldn’t send. Check your connection and wait 15 seconds between announcements.'
 }finally{
  intercomBusy=false
  updateIntercom()
 }
}
let speakerChoiceFor=''
function showSpeakerChoice(call){
 const key=me+'-'+(call?.level||0)
 if(key!==speakerChoiceFor){
  speakerChoiceFor=key
  $(call?'swap':'quiet').before($('speaker-choice'))
  $('notify-office').checked=call?.announceOnSpeaker!==false
 }
 $('speaker-choice').hidden=call?.level===2
 $('notify-office').disabled=busy||!connected
}
function draw(){
 updateIntercom()
 const occupied=connected&&meetingEnd>now()
 const videoBusy=connected&&roster.slice(22).some((_,i)=>stateFor(i+22)==='busy')
 $('toggle-room').classList.toggle('signal',!video&&(videoBusy||occupied))
 $('destination').textContent=video?'Bullpen':occupied?'Video Room · Meeting':videoBusy?'Video Room · Busy':'Video Room'
 $('hint').hidden=me!=null&&video
 $('hint').textContent=me==null?'Choose your name to manage your desk.':'Select a teammate for call details. Headsets indicate active calls.'
 $('meeting').hidden=me>=22
 table.disabled=!connected
 table.dataset.busy=String(occupied)
 table.textContent=!connected?'Offline':occupied?'End meeting':'Start meeting'
 $('availability').textContent=!connected?'Offline':occupied?'In meeting until '+stamp(meetingEnd):'Available'
 table.setAttribute('aria-label','Video Room · '+$('availability').textContent+' · '+table.textContent)
 const names=roster.map((_,i)=>nameFor(i))
 if(JSON.stringify(names)!==pickerNames){
  pickerNames=JSON.stringify(names)
  $('picker').replaceChildren(new Option('Choose your name',''))
  names.map((name,i)=>({name,i})).sort((a,b)=>a.name.localeCompare(b.name)).forEach(({name,i})=>{
   const repeated=names.indexOf(name)!==names.lastIndexOf(name)
   $('picker').add(new Option(name+(repeated?(i>=22?' · Video Room':' · Bullpen'):''),i))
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
  notify(level,`${lead.name} is on ${call} until ${stamp(lead.end)}.`)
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
 b.classList.toggle('long-name',i===2&&name==='Vaishnavi')

 b.title=name+' · '+(connected?(c?text(c):summary(i)):'Unknown');b.setAttribute('aria-label',b.title)
 })
 if(me==null){speakerChoiceFor='';return}
 showSpeakerChoice(mine)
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
 if(busy||!connected||me==null||me>=22)return
 if(typeof op==='number'&&duration===null&&!$('minutes').reportValidity())return
 const minutes=duration??$('minutes').valueAsNumber
 busy=true;draw()
 const key='s'+me
 const note=$('call-note').value.trim()
 const announceOnSpeaker=$('notify-office').checked
 const update=c=>{
 if(typeof op==='number')return {level:op,end:now()+minutes*60000,announceOnSpeaker,...(note ? {note} : {})}
 if(!c||c.end<=now())return
 if(op==='end')return null
 // Calls created before the intercom update may contain retired alert fields.
 const call={level:c.level,end:c.end,announceOnSpeaker:c.announceOnSpeaker!==false,...(c.note!=null?{note:c.note}:{})}
 if(op==='swap')return {...call,level:3-c.level,announceOnSpeaker:c.level===1?announceOnSpeaker:call.announceOnSpeaker}
 if(c.end<=now()+28200000)return {...call,end:c.end+600000}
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
 showRoom(false)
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
if(/^([0-9]|1[0-9]|2[0-8])$/.test(localStorage.bullpenDesk))selectDesk(Number(localStorage.bullpenDesk))
else draw()
let signature=''
function tick(){
 const key=JSON.stringify([{end:meetingEnd},...Object.values(data),...Object.values(statuses)].map(c=>c&&Math.max(0,Math.ceil((c.end-now())/60000))))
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
  meetingEnd=room.videoMeetingEnd||0
  profiles=room.profiles||{}
  statuses=room.statuses||{}
  data=room.calls||{}
  loaded=true
  connected=online
  draw()
 },lock)
}
start().catch(()=>{push.unavailable();lock()})

