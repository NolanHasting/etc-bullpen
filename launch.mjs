import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
const project='etcbullpen'
const run=(...args)=>execFileSync('firebase',[...args,'--project',project],{stdio:'inherit'})
const rosterFile=existsSync('roster.private.json')?'roster.private.json':'roster.json'
const roster=JSON.parse(readFileSync(rosterFile))
if(roster.length!==22||roster.some(x=>typeof x!=='string'||!x.trim()))throw Error('Check roster.json')
const file='desk.private.json'
const current=JSON.parse(execFileSync('firebase',['database:get','/passes','--project',project],{encoding:'utf8'}))
if(current && !existsSync(file))throw Error('Invites already exist. Use npm run deploy for code changes or restore your private backup.')
if(!existsSync(file)){
 const passes=Object.fromEntries(roster.map((_,i)=>[randomBytes(24).toString('hex'),'s'+i]))
 writeFileSync(file,JSON.stringify(passes),{mode:0o600,flag:'wx'})
}
const passes=JSON.parse(readFileSync(file))
if(current && (Object.keys(current).length!==22||Object.keys(current).some(k=>passes[k]!==current[k])))throw Error('Invitation set changed. Stopping to protect revocations.')
const links=Object.entries(passes).map(([key,seat])=>roster[Number(seat.slice(1))]+'  https://'+project+'.web.app/#'+seat+'-'+key)
writeFileSync('links.private.txt',links.join('\n')+'\n',{mode:0o600})
run('deploy','--only','database')
if(!current)run('database:update','/passes',file,'--force')
run('database:set','/room/roster',rosterFile,'--force')
run('deploy','--only','hosting')
console.log('Desk invitations saved to links.private.txt. Keep this file private.')
