export const H = 400, R = 10
export const maxScreens = 16
export function hostIndex(count:number){return count===3?1:0}
export function seatName(i:number,count:number){
  if(count===1)return 'Schermo unico'
  if(i===0)return 'Sinistra'
  if(i===count-1)return 'Destra'
  return count===3?'Centro':'Posto '+(i+1)
}
export type Mode = 'Prova'|'Hockey'|'Flipper'
export type Seat = { id:string, width:number, aspect:number, ready:boolean }
export type State = {
  seats:(Seat|null)[], mode:Mode, phase:'attesa'|'gioco'|'fine',
  x:number,y:number,vx:number,vy:number, bats:number[], flips:number[],
  score:number[], passes:number
}
export function bounds(s:State) {
  const b=[0]
  const factor=Math.max(1,...s.seats.map(p=>p?H*p.aspect/p.width:1))
  for(const seat of s.seats) b.push(b.at(-1)!+(seat?.width ?? 800)*factor)
  return b
}
export function blade(left:number,right:number,t:number) {
  const x=(left+right)/2, angle=-0.24-Math.sin(Math.PI*t/0.28)*0.85
  return [x,310,x+95*Math.cos(angle),310+95*Math.sin(angle)]
}
