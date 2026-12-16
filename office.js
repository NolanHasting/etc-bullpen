const positions=[[14,390],[98,390],[142,207],[210,390],[341,390],[425,390],[546,390],[630,390],[747,390],[831,390],...[0,1,2,3,4,5,6,7,8,9].map(i=>[117+i*82,57]),[959,227],[959,387]]
const plant=(x,y)=>`<g transform="translate(${x} ${y})"><path fill="#b96345" d="M-11 0h22l-3 16H-8Z"/><path fill="#439871" d="M0 2Q-19 1-18-16Q-4-16 0 2Q-8-17 2-27Q12-15 0 2Q5-20 19-14Q17 1 0 2"/></g>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export function office(el,open){
el.innerHTML=`<svg aria-hidden="true" viewBox="0 0 1060 565">
<defs><linearGradient id="m" x2="1" y2="1"><stop stop-color="#225484"/><stop offset=".45" stop-color="#0ba7bc"/><stop offset="1" stop-color="#ea8a82"/></linearGradient><pattern id="carpet" width="20" height="20" patternUnits="userSpaceOnUse"><path stroke="#9c9187" opacity=".1" d="M0 0v20M10 0v20"/></pattern></defs>
<rect x="9" y="10" width="1042" height="543" rx="19" fill="#dfd7cb" stroke="#557088" stroke-width="5"/>
<rect x="12" y="14" width="1036" height="532" fill="url(#carpet)"/>
${repeat(10,i=>`<g transform="translate(${113+i*82} 14)"><path fill="#fff9de" opacity=".45" d="M0 25h71L35 118h-70Z"/><rect width="73" height="32" fill="#c3f4ff" stroke="#fff" stroke-width="5"/><path stroke="white" stroke-width="3" d="M24 0v32M48 0v32M0 16h73"/></g>`)}
<rect x="14" y="15" width="82" height="301" rx="9" fill="url(#m)"/>
<path stroke="#fff" stroke-width="1" opacity=".28" d="${repeat(8,i=>'M14 '+(i*35+18)+'l82 50m0 -50l-82 50')}" fill="none"/>
<path d="M107 70v101h827V70" stroke="#168ebc" fill="none" stroke-width="12"/>
<g fill="#cbd8df" stroke="#364f65" stroke-width="5">${[197,319,525,729].map((x,i)=>`<rect x="${x}" y="350" width="${i?203:122}" height="200"/><path d="M${x+10} 356h${i?141:66}" stroke="#8ed8e5" stroke-width="9"/>`).join('')}</g>
<path stroke="#52657a" stroke-width="7" fill="none" d="M938 211v338m0-177h109M12 353h149"/>
<rect x="943" y="18" width="99" height="185" rx="9" fill="#ffefcd"/><rect x="949" y="22" width="88" height="99" fill="#526476" rx="6"/><rect x="958" y="30" width="70" height="52" rx="5" fill="#adc0c8"/><text x="992" y="67" text-anchor="middle" font-size="33">☕</text>
<g font-family="system-ui" font-weight="700" font-size="15" text-anchor="middle" fill="#435673"><text x="992" y="155">Kitchen</text><text x="865" y="314">ENTRY ↓</text><text x="561" y="314" letter-spacing="5">BULLPEN</text><text x="55" y="165" fill="white" font-size="24">ETC</text></g>
${repeat(4,i=>`<g transform="translate(${122+i*202} 215)"><path fill="none" d="M0 0Q101 58 202 0" stroke="#6c7174" stroke-width="2"/>${repeat(10,j=>`<circle cx="${j*20.2}" cy="${j*(10-j)*1.16+4}" r="6" fill="#ffec95" stroke="#fffbe7" stroke-width="3"/>`)}</g>`)}
${[[113,317],[314,302],[757,316],[959,180],[55,284],[177,528],[326,525],[918,527]].map(p=>plant(...p)).join('')}</svg>`
return positions.map(([x,y],i)=>desk(el,open,i,x,y))
}
function desk(el,open,i,x,y){
let btn=document.createElement('button')
btn.className='desk';btn.style.setProperty('--delay',-((i*1.73)%5)+'s');btn.style.left=x/10.6+'%';btn.style.top=y/5.65+'%';btn.onclick=()=>open(i)
btn.innerHTML=`<svg viewBox="0 0 80 102" aria-hidden="true"><ellipse cx="40" cy="96" rx="38" ry="5" fill="#544b47" opacity=".14"/><rect x="10" y="22" width="60" height="59" rx="16" fill="#13658c"/><g class="head" stroke="#433737" stroke-width="2.3"><g class="portrait"></g><path class="phones" fill="none" stroke="#243d64" stroke-width="6" d="M10 41V29a30 25 0 0 1 60 0v12M70 39q0 11-20 10"/></g><rect x="2" y="64" width="76" height="28" rx="5" fill="#fffefa" stroke="#8497aa" stroke-width="2"/><rect x="13" y="53" width="54" height="32" rx="4" fill="#40556c" stroke="#273b53" stroke-width="2"/><g class="work" fill="none" stroke="#9ee5ff" stroke-linecap="round" stroke-width="3"><path class="lines" d="M29 64h12m-12 6h21m-21 6h8"/><path class="cursor" stroke="#ffbc75" d="M42 76h4"/></g>
<g class="sound" stroke="white" stroke-width="3" stroke-linecap="round">${repeat(5,j=>`<path style="animation-delay:-${j*.27}s" d="M${28+j*6} 61v16"/>`)}</g>
<g class="muted"><path d="M26 65h6l8-6v20l-8-6h-6Z" fill="white"/><path d="M46 65l8 8m0-8-8 8" stroke="#ff979e" stroke-width="3.5" stroke-linecap="round"/></g><path d="M9 85h62" stroke="#a8b9ca" stroke-width="4"/><rect x="1" y="90" width="78" height="6" rx="2" fill="#179cc9"/></svg><span></span>`
const accessory=document.createElement('div')
accessory.className='desk-accessory'
accessory.setAttribute('aria-hidden','true')
btn.insertBefore(accessory,btn.lastChild)
el.append(btn);return btn
}


export function videoRoom(el,open){
 const lights=['#ffc762','#ff779e','#74ece1','#a7a1ff']
 const shelf=seed=>`<rect width="140" height="53" fill="#341f20" stroke="#8a5238" stroke-width="6"/>
 ${repeat(11,j=>{const h=17+(j*7+seed*9)%21
 return `<rect x="${10+j*9}" y="${48-h}" width="8" height="${h}" rx="1" fill="${['#92524a','#526877','#c69054','#64887a','#73496a'][(j+seed)%5]}"/><path d="M${11+j*9} 41h6" stroke="#ffd893"/>`})}
 <rect x="111" y="18" width="21" height="29" fill="#715786" stroke="#e7c28d" stroke-width="3"/><circle cx="121" cy="29" r="6" fill="#ffc982"/>`
 el.innerHTML=`<svg aria-hidden="true" viewBox="0 0 1060 565">
 <defs>
 <radialGradient id="amber"><stop stop-color="#ffbe63" stop-opacity=".62"/><stop offset="1" stop-color="#ff9a42" stop-opacity="0"/></radialGradient>
 <pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0L8 8M8 0L0 8" stroke="#ffebce" opacity=".055"/></pattern>
 </defs>
 <rect width="1060" height="565" fill="#412e34" stroke="#885031" stroke-width="27"/>
 <rect width="1060" height="565" fill="url(#weave)"/>
 ${repeat(7,i=>`<g transform="translate(${40+140*i} 9)">${shelf(i)}</g>`)}
 ${repeat(3,i=>`<g transform="translate(61 ${55+i*140}) rotate(90)">${shelf(i)}</g><g transform="translate(999 ${195+i*140}) rotate(-90)">${shelf(i+2)}</g>`)}
 <path d="M50 61Q290 125 530 61Q770 125 1010 61" stroke="#24171b" stroke-width="3" fill="none"/>
 ${repeat(33,i=>`<circle cx="${50+i*30}" cy="${65+i%16*(16-i%16)/2}" r="5" fill="${lights[i%4]}" style="filter:drop-shadow(0 0 6px ${lights[i%4]})"/>`)}
 <rect x="315" y="277" width="430" height="225" rx="24" fill="#713a42" stroke="#b47455" stroke-width="5"/>
 <rect x="326" y="288" width="408" height="203" rx="16" fill="none" stroke="#deac79" stroke-dasharray="4 7" stroke-width="3"/>
 ${repeat(6,i=>`<rect x="${384+i%3*122}" y="${i<3?300:435}" width="50" height="42" rx="13" fill="#ac5966" stroke="#402430" stroke-width="5"/>`)}
 <rect x="356" y="324" width="348" height="130" rx="12" fill="#f5dfbc" stroke="#aa744d" stroke-width="6"/>
 <circle cx="401" cy="377" r="136" fill="url(#amber)"/>
 <path d="M399 369v39m-16 0h32" stroke="#583938" stroke-width="7"/><path d="M381 337h36l10 35h-56Z" fill="#fff3ac" stroke="#d99840" stroke-width="3"/>
 <path d="M662 342l-23 40h10l-16 25h58l-16-25h10Z" fill="#276650"/><text x="662" y="352" text-anchor="middle" font-size="24" fill="#e88c23">★</text>
 ${repeat(15,i=>`<circle cx="${363+i*24}" cy="451" r="5" fill="${lights[i%4]}"/>`)}
 ${plant(107,101)}${plant(950,101)}${plant(290,484)}${plant(770,484)}
 <path d="M0 495h13v53H0M1047 495h13v53h-13" fill="#c19366"/>
 <text x="530" y="539" fill="#f8d7ac" text-anchor="middle" font-size="16" letter-spacing="4">VIDEO ROOM</text></svg>`
 return [[101,337],[101,165],[244,96],[489,96],[734,96],[877,165],[877,337]]
  .map(([x,y],i)=>desk(el,open,22+i,x,y))
}
