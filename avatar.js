const ears = {
 Bunny:'<path d="M24 25Q11 -13 32 4L39 27M46 24Q51 -12 63 3L58 30"/>',
 Bear:'<circle cx="19" cy="19" r="11"/><circle cx="61" cy="19" r="11"/>',
 Cat:'<path d="M13 37L14 4L34 18H48L66 4L67 39Z"/>',
 Frog:'<circle cx="25" cy="18" r="12"/><circle cx="55" cy="18" r="12"/>',
 Pup:'<path d="M28 18Q0 0 4 41Q10 50 20 32M52 18Q80 0 76 41Q70 50 60 32" fill="#96664c"/>',
 Fox:'<path d="M14 38L6 2L36 17H44L74 2L66 38Z"/><path fill="#ffe8c6" stroke="none" d="M17 23L12 10L28 21M63 23L68 10L52 21"/>'
}
const colors={Peach:'#ffad69',Lilac:'#b2a6f8',Rose:'#ffabb4',Mint:'#88d3ad',Honey:'#f7d471',Sky:'#91ccec',Cream:'#fff2d3',Cocoa:'#bf896d'}
const faces={
 Smile:['M29 33v3M51 33v3','M36 40q4 6 8 0'],
 Happy:['M24 36q5-10 10 0M46 36q5-10 10 0','M34 40h12q-6 13-12 0Z'],
 Wink:['M24 35q5-6 10 0M51 33v3','M36 40q5 6 10-1'],
 Calm:['M24 34q5 5 10 0M46 34q5 5 10 0','M37 42h6'],
 Wow:['M29 32v4M51 32v4','M37 43a3 3 0 1 0 6 0a3 3 0 1 0-6 0']
}
export const variants={animal:Object.keys(ears),color:Object.keys(colors),face:Object.keys(faces)}
export const defaults=i=>({animal:variants.animal[i%3],color:variants.color[i%6],face:'Smile'})
export function portrait({animal,color,face,photo}){
 const fill=colors[color]
 if(photo && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)){
  return `<circle cx="40" cy="30" r="30" fill="${fill}"/><image href="${photo}" x="13" y="3" width="54" height="54" style="clip-path:circle(27px at 40px 30px)"/>`
 }
 const [eye,mouth]=faces[face]
 const markings={
  Fox:'<path fill="#fff6de" stroke="none" d="M14 34Q32 31 40 44Q48 31 66 34Q66 57 40 57Q14 57 14 34"/>',
  Cat:'<path fill="none" d="M15 39l-9 -2m10 6-9 2m58-6 9-2m-10 6 9 2"/>',
  Frog:'<path d="M15 22a10 14 0 0 1 20 0v3H15ZM45 22a10 14 0 0 1 20 0v3H45Z" stroke="none"/>',
  Pup:'<ellipse fill="white" opacity=".55" stroke="none" cx="40" cy="42" rx="12" ry="9"/>'
 }
 return `<g fill="${fill}" stroke-linejoin="round">${ears[animal]}<rect x="12" y="15" width="56" height="43" rx="21"/>${markings[animal]||''}
 <g fill="none" stroke-linecap="round"><g transform="${animal==='Frog'?'translate(-14 -16) scale(1.35 1)':'translate(0 0)'}"><path class="eyes" stroke-width="${['Smile','Wow'].includes(face)?5:3.1}" d="${eye}"/></g><path class="smile" d="${mouth}" fill="${face==='Happy'?'#ff9188':'none'}"/><path stroke="#e77d73" stroke-width="4" d="M20 40h4M56 40h4"/></g></g>`
}
export function createEditor(accessories,role,nameFor,profileFor,save){
 const $=id=>document.getElementById(id)
 let draft,revision=0
 function refresh(){
  $('preview').querySelector('.portrait').innerHTML=portrait(draft)
  $('preview').querySelector('.desk-accessory').textContent=draft.icon==='default'?'':accessories[draft.icon].split(' ')[0]
  for(const b of $('profile').querySelectorAll('button[data-field]')){
   const field=b.dataset.field
   b.setAttribute('aria-pressed',draft[field]===b.value && !(draft.photo&&field==='animal'))
   b.disabled=field==='face'&&!!draft.photo
  }
 }
 function option(id,field,value,label,html){
  const b=document.createElement('button')
  b.type='button';b.dataset.field=field;b.value=value;b.title=label
  b.setAttribute('aria-label',label);b.innerHTML=html
  b.onclick=()=>{
   if(field==='animal'){
    revision++;delete draft.photo;$('desk-photo').value=''
    $('save-error').textContent='';$('save-profile').disabled=false
   }
   draft[field]=value;refresh()
  }
  $(id).append(b)
 }
 for(const animal of variants.animal)option('animals','animal',animal,animal,`<svg viewBox="0 -4 80 68" stroke="#433737" stroke-width="2.3">${portrait({...defaults(0),animal})}</svg>${animal}`)
 for(const color of variants.color)option('colors','color',color,color,`<i style="background:${colors[color]}"></i>`)
 for(const face of variants.face)option('faces','face',face,face,face)
 for(const [value,label] of Object.entries(accessories))option('choices','icon',value,value==='default'?'No accessory':label,value==='default'?'×':label.split(' ')[0])
 $('desk-photo').onchange=async()=>{
  const file=$('desk-photo').files[0]
  if(!file)return
  const token=++revision
  $('save-profile').disabled=true
  $('save-error').textContent=''
  try{
   const photo=await iconImage(file)
   if(token===revision){draft.photo=photo;refresh()}
  }catch{
   if(token===revision){$('save-error').textContent='Choose a valid PNG, JPEG or WebP under 5 MB.';$('desk-photo').value=''}
  }finally{if(token===revision)$('save-profile').disabled=false}
 }
 $('cancel-profile').onclick=()=>$('profile').close()
 $('profile-form').onsubmit=async e=>{
  e.preventDefault()
  if($('save-profile').disabled)return
  $('save-profile').disabled=true
  const name=$('display-name').value.trim()
  if(!name){$('save-error').textContent='Enter a name.';$('save-profile').disabled=false;return}
  try{await save({...draft,name});$('profile').close()}
  catch{$('save-error').textContent='Could not save. Check your connection and try again.'}
  finally{$('save-profile').disabled=false}
 }
 return i=>{
  revision++
  draft={...defaults(i),icon:role.get(nameFor(i))||'default',...profileFor(i)}
  $('display-name').value=nameFor(i)
  $('profile-title').textContent='Edit character'
  $('save-error').textContent=$('desk-photo').value=''
  $('save-profile').disabled=false
  refresh();$('profile').showModal();$('profile').scrollTop=0
 }
}
async function iconImage(file) {
 if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
  throw new Error('Choose a PNG, JPEG or WebP image under 5 MB.')
 }
 const image = await createImageBitmap(file)
 try {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const side = Math.min(image.width, image.height)
  const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,96,96)
  canvas.getContext('2d').drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 96, 96)
  return canvas.toDataURL('image/jpeg', 0.82)
 } finally {
  image.close()
 }
}
