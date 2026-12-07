import { Server, Room, type Client } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import express from 'express'
import { randomBytes } from 'node:crypto'
import { bounds, blade, hostIndex, maxScreens, H,R, type State, type Mode } from './shared.ts'
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
class Table extends Room {
  maxClients=3
  game:State={seats:[null,null,null],mode:'Prova',phase:'attesa',x:0,y:200,vx:0,vy:0,bats:[200,200],flips:[0,0,0],score:[0,0],passes:0}
  index(c:Client){return this.game.seats.findIndex(s=>s?.id===c.sessionId)}
  serve(direction=1){
    const s=this.game, edges=bounds(s)
    s.x=s.mode==='Prova'?24:edges.at(-1)!/2
    s.y=s.mode==='Flipper'?285:200
    s.vx=direction*650
    s.vy=s.mode==='Prova'?0:s.mode==='Flipper'?-145:36
  }
  start(mode:Mode){
    Object.assign(this.game,{mode,phase:'gioco',score:[0,0],passes:0,flips:this.game.seats.map(()=>0),bats:[200,200]})
    this.serve()
  }
  onCreate(options:{count?:number}={}){
    const count=options.count??3
    if(!Number.isInteger(count)||count<1||count>maxScreens)throw new Error('Numero di dispositivi non valido')
    this.maxClients=count
    this.game.seats=Array(count).fill(null)
    this.game.flips=Array(count).fill(0)
    this.roomId=randomBytes(4).toString('hex').toUpperCase()
    const s=this.game
    this.onMessage('seat',(c,i)=>{
      if(!Number.isInteger(i)||i<0||i>=s.seats.length||s.seats[i]||s.phase!=='attesa')return
      const old=this.index(c)
      if(old>=0)s.seats[old]=null
      s.seats[i]={id:c.sessionId,width:800,aspect:2,ready:false}
    })
    this.onMessage('calibrate',(c,data)=>{
      const w=data?.width,aspect=data?.aspect
      if(!Number.isFinite(aspect)||aspect<=1||aspect>8)return
      const seat=s.seats[this.index(c)]
      if(!seat||!Number.isFinite(w)||w<150||w>4000)return
      if((seat.width!==w || seat.aspect!==aspect) && s.phase!=='attesa')s.phase='attesa'
      seat.aspect=aspect;seat.width=w;seat.ready=true
    })
    this.onMessage('start',(c,m)=>{
      if(this.index(c)===hostIndex(s.seats.length)&&s.seats.every(p=>p?.ready)&&['Prova','Hockey','Flipper'].includes(m))this.start(m)
    })
    this.onMessage('move',(c,y)=>{
      const i=this.index(c)
      if(s.phase==='gioco'&&s.mode==='Hockey'&&(i===0||i===s.seats.length-1)&&Number.isFinite(y))s.bats[i===0?0:1]=clamp(y,42,H-42)
    })
    this.onMessage('tap',c=>{
      const i=this.index(c)
      if(i>=0&&s.phase==='gioco'&&s.mode==='Flipper'&&s.flips[i]<=0)s.flips[i]=0.28
    })
    this.setSimulationInterval(()=>{for(let i=0;i<2;i++)this.step(1/60);this.broadcast('table',s)},1000/30)
  }
  onLeave(c:Client){
    const i=this.index(c)
    if(i>=0){this.game.seats[i]=null;this.game.phase='attesa'}
  }
  step(dt:number){
    const s=this.game
    if(s.phase!=='gioco')return
    const b=bounds(s), end=b.at(-1)!,old=s.x
    if(s.mode==='Hockey'&&s.seats.length===1){
      s.bats[1]=clamp(s.bats[1]+clamp(s.y-s.bats[1],-110*dt,110*dt),42,H-42)
    }
    s.x+=s.vx*dt;s.y+=s.vy*dt
    if(s.y<R||s.y>H-R){s.y=clamp(s.y,R,H-R);s.vy*=-1}
    if(s.mode==='Flipper'){
      for(const edge of b.slice(1,-1))if((old<edge)!==(s.x<edge))s.passes++
      s.flips.forEach((t,i)=>{
        const [x,y,u,v]=blade(b[i],b[i+1],t),dx=u-x,dy=v-y
        const k=clamp(((s.x-x)*dx+(s.y-y)*dy)/(dx*dx+dy*dy),0,1)
        const nx=s.x-x-k*dx,ny=s.y-y-k*dy,d=Math.hypot(nx,ny)
        if(d>0&&d<R+7){
          s.x+=(R+7-d)*nx/d;s.y+=(R+7-d)*ny/d
          const dot=(s.vx*nx+s.vy*ny)/d
          if(dot<0){s.vx-=2*dot*nx/d;s.vy-=2*dot*ny/d}
          if(t>0)s.vy=-320
        }
        s.flips[i]=Math.max(0,t-dt)
      })
    }
    const left=s.vx<0, pad=left?32:end-32
    if(s.mode==='Hockey'&&(left?old>=pad&&s.x<=pad:old<=pad&&s.x>=pad)){
      const offset=s.y-s.bats[left?0:1]
      if(Math.abs(offset)<=42+R){s.x=pad;s.vx=left?690:-690;s.vy=offset*5}
    }
    if(s.x<R||s.x>end-R){
      if(s.mode==='Hockey'&&Math.abs(s.y-H/2)<110){
        s.score[left?1:0]++
        if(Math.max(...s.score)>=3)s.phase='fine'
        else this.serve(left?1:-1)
      }else{s.x=clamp(s.x,R,end-R);s.vx*=-1}
    }
  }
}
const server=new Server({transport:new WebSocketTransport(),express:app=>{app.use(express.static('dist'))},greet:false})
server.define('tavolo',Table)
await server.listen(Number(process.env.PORT||2567),process.env.HOST||'127.0.0.1')
