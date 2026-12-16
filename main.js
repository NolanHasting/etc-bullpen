import {initializeApp} from 'firebase/app'
import {getAuth,signInAnonymously,signOut,connectAuthEmulator} from 'firebase/auth'
import {getDatabase,ref,get,set,onValue,connectDatabaseEmulator,runTransaction} from 'firebase/database'
import {office} from './office.js'
const $=id=>document.getElementById(id)
const local=location.hostname==='127.0.0.1'&&location.search==='?emulator'
const invite=location.hash.slice(1)
if(invite)history.replaceState(null,'',location.pathname+location.search)
let db,auth,me,roster,connected=false,data={},offset=0,previous=null,duration=30,busy=false,timeout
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
const nameFor = i => profileFor(i).name || roster[i]
// Public directory choices, independent of the private seat assignments.
const teams = {
 comms: 'Alaisa Aliyah Emily Kevin Moxy', video: 'Ash Chase David Eileen Erin Ian Lydia Nolan',
 web: 'Hari Jon Joshita Rachel Sai Jay', design: 'Kayla Scarlett Ty',
 learning: 'Dom Taylor Catalina Deniz Macy Sage', gator: 'Jason Michael Student Bryce Cat Mark Sylvia Thomas'
}
const role = new Map(Object.entries(teams).flatMap(([icon,names])=>names.split(' ').map(name=>[name,icon])))
for(const name of [...role.keys()].sort()) $('team').add(new Option(name,name))
$('team').onchange=()=>{
 const name=$('team').value
 $('desk-name').value=name
 if(!name)$('desk-name').focus()
 chooseIcon(role.get(name)||'default')
}
function chooseIcon(value){
 $('desk-icon').value=value
 for(const b of $('choices').children)b.setAttribute('aria-pressed',b.value===value)
}
$('desk-icon').onchange=()=>{
 chooseIcon($('desk-icon').value)
 $('remove-photo').checked=true
 $('desk-photo').value=''
}
let selected=null
function join(i=null){
 selected=i
 $('join-title').textContent=i===null?'Join the office':'Desk '+(i+1)
 $('problem').textContent=$('link').value=''
 $('access').showModal()
 $('link').focus()
}
$('join').onclick=()=>join()
$('back').onclick=()=>$('access').close()
$('join-form').onsubmit=e=>{
 e.preventDefault()
 const token=$('link').value.trim().split('#').pop()
 if(!/^s([0-9]|1[0-9]|2[01])-[0-9a-f]{48}$/.test(token)){
  $('problem').textContent='Paste the complete link from your invitation.'
  return
 }
 if(selected!==null&&!token.startsWith('s'+selected+'-')){
  $('problem').textContent='That link is for another desk. Choose the matching desk or use “Use desk link”.'
  return
 }
 location.replace(location.pathname+location.search+'#'+token)
 location.reload()
}
function inspect(i) {
 if(!roster)return join(i)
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
 const name=nameFor(me)
 const numbered=/^Desk [0-9]+$/.test(name)
 $('profile-title').textContent=numbered?'Who’s at '+name+'?':'Customize my desk'
 $('team').value=role.has(name)?name:''
 $('desk-name').value=numbered?'':name
 $('save-error').textContent=''
 chooseIcon(profile.icon || role.get(name) || 'default')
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
 const name = $('desk-name').value.trim()
 if (!name || !connected) return $('save-error').textContent=name?'Reconnect to save your desk.':'Enter a display name.'
 $('save-profile').disabled = true
 try {
  const file = $('desk-photo').files[0]
  const photo = file ? await iconImage(file) : $('remove-photo').checked ? '' : profileFor(me).photo
  const profile = {name, icon: $('desk-icon').value}
  if (photo) profile.photo = photo
  await set(ref(db, 'room/profiles/s' + me), profile)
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
 if(!roster)return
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
 b.lastChild.textContent=name.split(' ')[0]==='Desk'?name:name.split(' ')[0]

 b.title=name+' · '+(connected?text(c):'Unknown');b.setAttribute('aria-label',b.title)
 $('list').children[i].textContent=b.title
 })
 $('hello').textContent='Hello, '+nameFor(me)+'!'
 $('who').textContent='Desk '+(me+1)
 $('new').hidden=!!mine;$('active').hidden=!mine
 $('my').textContent=[text(mine),mine?.note].filter(Boolean).join('\n');$('swap').textContent=mine?.level===1?'Switch to silence':'Switch to quiet voices'
 for(let id of ['quiet','silent','swap','extra','end'])$(id).disabled=busy||!connected
 $('extra').disabled||=mine?.end>now()+6600000
}
async function change(op){
 if(busy||!connected)return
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
 if(!(await runTransaction(ref(db,'room/calls/'+key),update,{applyLocally:false})).committed)toast('Request changed. Check the current time.')
 else if(typeof op==='number')$('call-note').value=''
 }catch{toast('Could not save your request. Check your connection and desk link.')}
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
$('leave').onclick=async()=>{await signOut(auth);location.replace(location.pathname)}
desks.forEach((b,i)=>{
 const name='Desk '+(i+1)
 b.lastChild.textContent=name;b.dataset.l='0'
 const item=document.createElement('button')
 item.textContent=name;item.onclick=()=>inspect(i);$('list').append(item)
})
function show(){
 $('board').classList.remove('joining')
 $('access').close()
 $('hint').textContent='Select a teammate for call details. Headsets indicate active calls.'
 $('board').hidden=$('wall').hidden=$('bell').hidden=false;$('gate').hidden=true;label()
 $('who').textContent=roster[me]
 if(/^Desk [0-9]+$/.test(nameFor(me)) && !sessionStorage['asked-'+me]){sessionStorage['asked-'+me]='yes';$('customize').click()}
 draw()
 $('scroll').scrollLeft=desks[me].offsetLeft-$('scroll').clientWidth/2
 let signature=''
 function tick(){let k=JSON.stringify(Object.values(data).map(c=>c&&Math.max(0,Math.ceil((c.end-now())/60000))));if(signature!==k){draw();signature=k}}
 setInterval(tick,1000);document.addEventListener('visibilitychange',tick)
}
function lock(){
 if(roster){signOut(auth).finally(()=>location.reload());return}
 connected=false;document.body.classList.remove('wall');$('info').close();$('profile').close();$('gate').hidden=false;$('wall').hidden=$('bell').hidden=true;$('note').textContent='Could not join. Check your personal link or ask for a fresh invitation.'}
async function start(){
 const config=local?{projectId:'demo-bullpen',apiKey:'demo',databaseURL:'https://demo-bullpen-default-rtdb.firebaseio.com'}:await (await fetch('/__/firebase/init.json')).json()
 const app=initializeApp(config)
 auth=getAuth(app);db=getDatabase(app)
 if(local){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectDatabaseEmulator(db,'127.0.0.1',9000)}
 await auth.authStateReady()
 if(!invite&&!auth.currentUser)return
 $('note').textContent='Joining the office…'
 const user=auth.currentUser||(await signInAnonymously(auth)).user
 const member=ref(db,'members/'+user.uid)
 if(invite){
 if(!/^s([0-9]|1[0-9]|2[01])-[0-9a-f]{48}$/.test(invite))throw Error()
 const [seat,pass]=invite.split('-')
 await set(member,pass)
 localStorage['seat-'+user.uid]=seat
 }
 const seat=localStorage['seat-'+user.uid]
 if(!seat)throw Error()
 me=Number(seat.slice(1))
 onValue(ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0)
 onValue(ref(db,'.info/connected'),s=>{connected=s.val();draw()})
 onValue(ref(db,'room'),s=>{
 let room=s.val()
 if(!Array.isArray(room?.roster)||room.roster.length!==22||!room.roster[me])return lock()
 roster &&= room.roster
 profiles=room.profiles||{}
 data=room.calls||{}
 if(!roster){roster=room.roster;show()}else draw()
 },lock)
}
start().catch(lock)
