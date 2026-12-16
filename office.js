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
return positions.map(([x,y],i)=>{
let btn=document.createElement('button')
btn.className='desk';btn.style.setProperty('--delay',-((i*1.73)%5)+'s');btn.style.left=x/10.6+'%';btn.style.top=y/5.65+'%';btn.onclick=()=>open(i)
const fur=['#ffad69','#b2a6f8','#ffabb4','#88d3ad','#f7d471','#91ccec'][i%6]
btn.innerHTML=`<svg viewBox="0 0 80 102" aria-hidden="true"><ellipse cx="40" cy="96" rx="38" ry="5" fill="#544b47" opacity=".14"/><rect x="10" y="22" width="60" height="59" rx="16" fill="#13658c"/><g class="head" stroke="#433737" stroke-width="2.3" fill="${fur}">${i%3===0?'<path d="M24 25Q11 -13 32 4L39 27M46 24Q51 -12 63 3L58 30"/>':i%3===1?'<circle cx="19" cy="19" r="11"/><circle cx="61" cy="19" r="11"/>':'<path d="M13 37L14 4L34 18H48L66 4L67 39Z"/>'}<rect x="12" y="15" width="56" height="43" rx="21"/><path class="eyes" stroke-width="5" stroke-linecap="round" d="M29 33v3M51 33v3"/><path class="smile" d="M36 40q4 6 8 0" fill="none"/><path stroke="#e77d73" stroke-width="4" stroke-linecap="round" d="M20 40h4M56 40h4"/><path class="phones" fill="none" stroke="#243d64" stroke-width="6" d="M10 41V29a30 25 0 0 1 60 0v12M70 39q0 11-20 10"/></g><rect x="2" y="64" width="76" height="28" rx="5" fill="#fffefa" stroke="#8497aa" stroke-width="2"/><rect x="13" y="53" width="54" height="32" rx="4" fill="#40556c" stroke="#273b53" stroke-width="2"/><g fill="${fur}" stroke="#433737" stroke-width="1.6"><ellipse class="paw left" cx="10" cy="73" rx="6" ry="7"/><ellipse class="paw right" cx="70" cy="73" rx="6" ry="7"/></g>
<g class="work" fill="none" stroke="#9ee5ff" stroke-linecap="round" stroke-width="3"><path d="M29 64h12m-12 6h21m-21 6h8"/><path class="cursor" stroke="#ffbc75" d="M42 76h4"/></g>
<g class="sound" stroke="white" stroke-width="3" stroke-linecap="round">${repeat(5,j=>`<path style="animation-delay:-${j*.27}s" d="M${28+j*6} 61v16"/>`)}</g>
<g class="record"><circle cx="40" cy="69" r="9" fill="white"/><circle cx="40" cy="69" r="6" fill="#ee3452"/></g><path d="M9 85h62" stroke="#a8b9ca" stroke-width="4"/><rect x="1" y="90" width="78" height="6" rx="2" fill="#179cc9"/></svg><span></span>`
const accessory=document.createElement('div')
accessory.className='desk-accessory'
accessory.setAttribute('aria-hidden','true')
btn.insertBefore(accessory,btn.lastChild)
el.append(btn);return btn})
}
