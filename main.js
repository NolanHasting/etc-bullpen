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
const nameFor = i => roster[i]
// Default accessories reflect the ETC team directory.
const role = new Map(Object.entries({
 comms: 'Alaisa Aliyah Emily Kevin Moxy', video: 'Ash Erin Ian Nolan',
 web: 'Hari Jon Joshita Rachel Sai', design: 'Kayla Scarlett Ty',
 learning: 'Dom Taylor', gator: 'Jason Michael Student'
}).flatMap(([icon,names])=>names.split(' ').map(name=>[name,icon])))
function chooseIcon(value){
 $('desk-icon').value=value
 for(const b of $('choices').children)b.setAttribute('aria-pressed',b.value===value)
}
$('desk-icon').onchange=()=>{
 chooseIcon($('desk-icon').value)
 $('remove-photo').checked=true
 $('desk-photo').value=''
}
function selectDesk(i){
 if(busy)return
 me=i
 localStorage.bullpenDesk=String(i)
 $('call-note').value=''
 $('board').classList.remove('joining')
 $('hint').textContent='Select a teammate for call details. Headsets indicate active calls.'
 $('scroll').scrollLeft=desks[me].offsetLeft-$('scroll').clientWidth/2
 draw()
}
function inspect(i) {
 if(me==null)return selectDesk(i)
 const call = current(i)
 $('person').textContent = nameFor(i)
 $('details').textContent = connected ? [text(call), call?.note].filter(Boolean).join('\n') : 'Waiting for connection'
 $('info').showModal()
}

for (const [value, label] of Object.entries(accessories)) {
 $('desk-icon').add(new Option(label, value))
 const b=document.createElement('button')
 b.type='button';b.value=value;b.title=label;b.setAttribute('aria-label',label)
 b.textContent=value==='default'?'✦':label.split(' ')[0]
 b.onclick=()=>{chooseIcon(value);$('remove-photo').checked=true;$('desk-photo').value=''}
 $('choices').append(b)
}

$('customize').onclick = () => {
 const profile = profileFor(me)
 $('profile-title').textContent=nameFor(me)+'’s desk'
 $('save-error').textContent=''
 chooseIcon(profile.icon || role.get(nameFor(me)) || 'default')
 $('desk-photo').value = ''
 $('remove-photo').checked = false
 $('remove-photo').disabled = !profile.photo
 $('profile').showModal()
}
$('cancel-profile').onclick = () => $('profile').close()

async function iconImage(file) {
 if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
  throw new Error('Choose a PNG, JPEG or WebP image under 5 MB.')
 }
 const image = await createImageBitmap(file)
 try {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const side = Math.min(image.width, image.height)
  canvas.getContext('2d').drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 96, 96)
  return canvas.toDataURL('image/jpeg', 0.82)
 } finally {
  image.close()
 }
}

$('profile-form').onsubmit = async event => {
 event.preventDefault()
 if(!connected)return $('save-error').textContent='Reconnect to save your desk.'
 $('save-profile').disabled = true
 try {
  const file = $('desk-photo').files[0]
  const photo = file ? await iconImage(file) : $('remove-photo').checked ? '' : profileFor(me).photo
  const profile = {icon: $('desk-icon').value}
  if (photo) profile.photo = photo
  await set(ref(db, 'office/profiles/s' + me), profile)
  $('profile').close()
 } catch (error) {
  $('save-error').textContent=error.message?.startsWith('Choose')?error.message:'Could not save the desk. Check the image and connection.'
 } finally {
  $('save-profile').disabled = false
 }
}
function alerts(){return 'Notification'in window&&Notification.permission==='granted'&&localStorage.alerts==='yes'}
function label(){$('bell').textContent=alerts()?'Alerts on ✓':'Enable alerts'}
function notify(title,body){try{new Notification(title,{body,tag:'bullpen',silent:true})}catch{toast('Desktop alerts unavailable in this browser.')}}
$('bell').onclick=async()=>{
 if(alerts()){localStorage.alerts='no';label();return}
 try{if(await Notification.requestPermission()!=='granted')throw Error()
 localStorage.alerts='yes';label();notify('The Bullpen','Alerts enabled. Keep this tab open.')}
 catch{toast('Allow notifications in your desktop browser’s site settings.')}
}
function draw(){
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
 if(connected&&previous!==null&&level>previous&&lead.i!==me&&alerts())notify(levels[level],level===2?'Please move conversations outside until '+stamp(lead.end):'Please lower your voice until '+stamp(lead.end))
 previous=connected?level:null
 $('calls').replaceChildren()
 if(!calls.length||!connected)$('calls').textContent=connected?'No calls right now.':'Waiting for updates…'
 if(connected)for(let c of calls){let btn=document.createElement('button');btn.textContent=c.name+' · '+levels[c.level]+' · '+Math.ceil((c.end-now())/60000)+'m';if(c.note){const note=document.createElement('small');note.textContent=c.note;btn.append(note)}btn.onclick=()=>inspect(c.i);$('calls').append(btn)}
 desks.forEach((b,i)=>{
 let c=current(i),name=nameFor(i)
 const profile=profileFor(i)
 const icon=b.querySelector('.desk-accessory')
 const accessory=accessories[profile.icon || role.get(name.split(' ')[0])]
 const photo=/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(profile.photo || '') ? profile.photo : ''
 if (icon.dataset.value !== (photo || accessory || '')) {
  icon.dataset.value=photo || accessory || ''
  icon.replaceChildren()
  if(photo){const image=new Image();image.alt='';image.src=photo;icon.append(image)}
  else if(accessory && profile.icon !== 'default')icon.textContent=accessory.split(' ')[0]
 }
 b.dataset.l=connected?c?.level||0:0;b.classList.toggle('you',i===me)
 b.lastChild.textContent=name

 b.title=name+' · '+(connected?text(c):'Unknown');b.setAttribute('aria-label',b.title)
 $('list').children[i].textContent=b.title
 })
 if(me==null)return
 $('hello').textContent='Hello, '+nameFor(me)+'!'
 $('who').textContent='Desk '+(me+1)
 $('new').hidden=!!mine;$('active').hidden=!mine
 $('my').textContent=[text(mine),mine?.note].filter(Boolean).join('\n');$('swap').textContent=mine?.level===1?'Switch to silence':'Switch to quiet voices'
 for(let id of ['quiet','silent','swap','extra','end'])$(id).disabled=busy||!connected
 $('extra').disabled||=mine?.end>now()+6600000
}
async function change(op){
 if(busy||!connected||me==null)return
 busy=true;draw()
 const key='s'+me
 const note=$('call-note').value.trim()
 const update=c=>{
 if(typeof op==='number')return {level:op,end:now()+duration*60000,...(note ? {note} : {})}
 if(!c||c.end<=now())return
 if(op==='end')return null
 if(op==='swap')return {...c,level:3-c.level}
 if(c.end<=now()+6600000)return {...c,end:c.end+600000}
 }
 try{
 if(!(await runTransaction(ref(db,'office/calls/'+key),update,{applyLocally:false})).committed)toast('Request changed. Check the current time.')
 else if(typeof op==='number')$('call-note').value=''
 }catch{toast('Could not save your request. Try again when connected.')}
 finally{busy=false;draw()}
}
for(let id of ['extra','swap','end'])$(id).onclick=()=>change(id)
$('quiet').onclick=()=>change(1);$('silent').onclick=()=>change(2)
for(let m of [15,30,45,60]){
 const btn=document.createElement('button');btn.textContent=m+' min';btn.setAttribute('aria-pressed',duration===m)
 btn.onclick=()=>{duration=m;for(let b of $('times').children)b.setAttribute('aria-pressed',b===btn)}
 $('times').append(btn)
}
$('mode').onclick=()=>{$('scroll').hidden=!$('scroll').hidden;$('list').hidden=!$('scroll').hidden;$('mode').textContent=$('list').hidden?'List view':'Map view'}
$('wall').onclick=()=>document.body.classList.add('wall')
$('exit').onclick=()=>document.body.classList.remove('wall')
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('exit').click()})
$('leave').onclick=()=>{
 if(busy)return
 delete localStorage.bullpenDesk
 me=null
 $('call-note').value=''
 $('board').classList.add('joining')
 $('hint').textContent='Choose your name to manage your desk.'
 draw()
}
roster.map((name,i)=>({name,i})).sort((a,b)=>a.name.localeCompare(b.name)).forEach(({name,i})=>{
 $('picker').add(new Option(name,i))
})
$('picker').onchange=()=>{
 if($('picker').value!=='')selectDesk(Number($('picker').value))
 $('picker').value=''
}
desks.forEach((b,i)=>{
 const item=document.createElement('button')
 item.onclick=()=>inspect(i);$('list').append(item)
})
$('wall').hidden=$('bell').hidden=false
label()
if(/^([0-9]|1[0-9]|2[01])$/.test(localStorage.bullpenDesk))selectDesk(Number(localStorage.bullpenDesk))
else draw()
let signature=''
function tick(){
 const key=JSON.stringify(Object.values(data).map(c=>c&&Math.max(0,Math.ceil((c.end-now())/60000))))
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
 let online=false,loaded=false
 onValue(ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0)
 onValue(ref(db,'.info/connected'),s=>{online=s.val();connected=online&&loaded;draw()})
 onValue(ref(db,'office'),s=>{
  const room=s.val()||{}
  profiles=room.profiles||{}
  data=room.calls||{}
  loaded=true
  connected=online
  draw()
 },lock)
}
start().catch(lock)
