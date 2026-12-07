import { Client, type Room } from '@colyseus/sdk'
import { Application,Graphics } from 'pixi.js'
import { bounds,blade,H,R,names,type State } from './shared'
import './style.css'
const el=<T extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<T>(q)!
const buttons=names.map((n,i)=>{
  const b=document.createElement('button');b.textContent=n;b.onclick=()=>room.send('seat',i);el('#seats').append(b);return b
})
let room:Room,s:State,idx=-1,drag=false
let app:Application,ink:Graphics
const error=(msg:string)=>el('#error').textContent=msg
async function renderer(){
  const a=new Application()
  await a.init({width:innerWidth,height:innerHeight,background:0x091e2c,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true,preference:'webgl'})
  app=a;ink=new Graphics();app.stage.addChild(ink);el('#arena').append(app.canvas)
  app.ticker.add(draw)
}
// Keep a landscape playing area centered inside narrow or split-screen windows.
function fieldHeight(){return Math.min(innerHeight,innerWidth/1.1)}
function camera(){
  const b=bounds(s),w=b[idx+1]-b[idx],scale=Math.min(innerWidth/w,fieldHeight()/H)
  return {b,scale,top:(innerHeight-H*scale)/2,left:(innerWidth-w*scale)/2}
}
function draw(){
  if(!s||idx<0||s.phase==='attesa')return
  const {b,scale,top,left}=camera(),g=ink
  g.clear();g.scale.set(scale);g.position.set(left-b[idx]*scale,top)
  g.rect(0,0,b[3],H).fill(0x123746)
  for(let x=15;x<b[3];x+=44)for(let y=18;y<H;y+=44)g.circle(x,y,1.4).fill(0x315564)
  g.rect(0,1,b[3],H-2).stroke({width:3,color:0x65baa9})
  const mid=b[3]/2
  g.moveTo(mid,0).lineTo(mid,H).stroke({width:2,color:0x467276})
  g.circle(mid,H/2,65).stroke({width:2,color:0x467276})
  if(s.mode==='Hockey'){
    ;[0,1].forEach(i=>{
      const color=i?0xffa489:0xbef480,x=i?b[3]-20:20
      g.rect(i?b[3]-5:0,90,5,220).fill(color)
      g.roundRect(x-4,s.bats[i]-42,8,84,4).fill(color)
    })
  }
  if(s.mode==='Flipper')s.flips.forEach((t,i)=>{
    const [x,y,u,v]=blade(b[i],b[i+1],t)
    g.moveTo(x,y).lineTo(u,v).stroke({width:14,color:0xffac89,cap:'round'})
    g.circle(x,y,4).fill(0x153340)
  })
  g.circle(s.x,s.y,R+5).fill({color:0xf4f2bd,alpha:.16});g.circle(s.x,s.y,R).fill(0xfff7bd)
  el('#arena').dataset.ball=String(s.x>=b[idx]&&s.x<b[idx+1])
}
function ui(state:State){
  s=state;el('#arena').dataset.bats=s.bats.join(',');el('#arena').dataset.flips=s.flips.map(t=>t>0?'1':'0').join(',');idx=s.seats.findIndex(p=>p?.id===room.sessionId)
  const wait=s.phase==='attesa',center=idx===1,all=s.seats.every(p=>p?.ready)
  el('main').hidden=!wait;el('#arena').hidden=wait
  el('aside').hidden=wait&&!(center&&all);el('aside').classList.toggle('wait',wait)
  el('#controls').hidden=!center;el('#cal').hidden=idx<0
  buttons.forEach((button,i)=>{button.disabled=!!s.seats[i];button.textContent=names[i]+(i===idx?' · tu':s.seats[i]?' · occupato':'')})
  const ready=s.seats.filter(p=>p?.ready).length
  el('#count').textContent=ready+'/3 calibrati · Il centro avvia il gioco.'
  const phrase=s.mode==='Hockey'?(s.phase==='fine'?'Vince '+names[s.score[0]===3?0:2]+' · ':'')+s.score.join(' – '):s.mode==='Flipper'?s.passes+(s.passes===1?' passaggio':' passaggi')+' · Tocca':'Passaggio libero'
  el('#status').textContent=wait?'Tavolo pronto':names[idx]+' · '+phrase
  el('#start').textContent=wait?'Avvia':s.phase==='fine'?'Rivincita':'Riparti'
}
async function enter(create:boolean){
  el<HTMLButtonElement>('#create').disabled=true;el<HTMLButtonElement>('form button').disabled=true;error('')
  try{
    if(!app)await renderer()
    const client=new Client(import.meta.env.VITE_GAME_SERVER_URL || location.origin)
    room=create?await client.create('tavolo'):await client.joinById(el<HTMLInputElement>('form input').value.trim().toUpperCase())
    room.onMessage('table',ui)
    room.onLeave(()=>{el('main').hidden=false;el('#arena').hidden=true;el('aside').hidden=true;el('#lobby').hidden=true;el('#entry').hidden=false;error('Connessione chiusa. Entra di nuovo con il codice stanza.')})
    el('#entry').hidden=true;el('#lobby').hidden=false;el('#code').textContent=room.roomId
  }catch{error('Ingresso non riuscito. Controlla il codice, i posti liberi e la connessione.')}
  finally{el<HTMLButtonElement>('#create').disabled=false;el<HTMLButtonElement>('form button').disabled=false}
}
el('#create').onclick=()=>enter(true)
el('form').onsubmit=e=>{e.preventDefault();enter(false)}
function calibrate(){
  const field=el<HTMLInputElement>('#width')
  if(!field.reportValidity())return
  const aspect=innerWidth/fieldHeight()
  error('')
  room.send('calibrate',{width:Math.round(field.value?Number(field.value)*8:H*aspect),aspect})
}
el('#ready').onclick=calibrate
el('#start').onclick=()=>room.send('start',el<HTMLSelectElement>('select').value)
window.addEventListener('resize',()=>{app?.renderer.resize(innerWidth,innerHeight);if(s?.seats[idx]?.ready)calibrate()})
function move(e:PointerEvent){
  if(!drag||s.mode!=='Hockey'||idx===1)return
  const {top,scale}=camera();room.send('move',(e.clientY-top)/scale)
}
const arena=el('#arena')
arena.onpointerdown=e=>{arena.setPointerCapture(e.pointerId);drag=true;if(s.mode==='Flipper')room.send('tap');else move(e)}
arena.onpointermove=move
arena.onpointerup=arena.onpointercancel=()=>{drag=false}
