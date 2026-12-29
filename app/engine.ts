export type Side=0|1
export type Point={x:number,y:number}
export type Unit=Point&{id:number,side:Side,kind:number,hp:number,moved:boolean,hit:boolean,slow:boolean}
export type Field={side:Side,anchors:number[],mode:'trap'|'ward',shifted?:boolean}
export type Entry={side:Side,turn:number,text:string,type:'start'|'move'|'hit'|'field'|'break'|'end'|'kill'}
export type Game={rules:2,units:Unit[],fields:Field[],side:Side,turn:number,ap:number,winner:Side|'draw'|null,log:Entry[],step:number,ready:[boolean,boolean],used:string[],free:{ward:boolean,trap:boolean}}
export type Motion='move'|'travel'|'shift'
export type Command={type:Motion,id:number,x:number,y:number,via?:number}|{type:'hit',id:number,target:number}|{type:'field',anchors:number[],mode:Field['mode']}|{type:'dissolve',index:number}|{type:'end'}|{type:'resign'}
export const roster=[
 {name:'Frostfang',element:'Ice',role:'Striker',hp:100,atk:35,move:3,range:1,travel:'Moves up to 3 in a straight line. Hits slow the target for its next turn.'},
 {name:'Emberwing',element:'Fire',role:'Ranger',hp:75,atk:25,move:2,range:3,travel:'Flies 2 diagonally or 1 straight over units and ward edges.'},
 {name:'Thornscale',element:'Nature',role:'Warden',hp:115,atk:25,move:2,range:2,travel:'Moves 2 in any direction. Heals 10 HP at turn start in an allied ward.'},
 {name:'Solarius',element:'Light',role:'Guardian',hp:200,atk:30,move:1,range:1,travel:'Steps 1 in any direction. Immune to pushes. Cannot use ward travel.'},
 {name:'Nightveil',element:'Shadow',role:'Assassin',hp:85,atk:45,move:'L',range:1,travel:'Leaps 2 then 1 sideways, over units and ward edges. Immune to slow.'},
 {name:'Stormhorn',element:'Storm',role:'Breaker',hp:125,atk:30,move:2,range:1,travel:'Moves 2 in a straight line. Hits push non-Guardians 1 square if clear.'}
]
export const sq=(p:Point)=>'ABCDEFGHIJKL'[p.x]+(12-p.y)
export const inBoard=(p:Point)=>!!p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<12&&p.y<12
export const dist=(a:Point,b:Point)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))
export const at=(g:Game,p:Point)=>g.units.find(u=>u.hp>0&&u.x===p.x&&u.y===p.y)
export const name=(u:Unit)=>roster[u.kind].name
export const enemy=(s:Side):Side=>s===0?1:0
export const tiles=Array.from({length:144},(_,i)=>({x:i%12,y:Math.floor(i/12)}))
export const flip=(p:Point):Point=>({x:11-p.x,y:11-p.y})
export const army=12
export const startAP=(g:Game)=>g.turn===1?2:3
export const setup=(g:Game)=>!g.ready[0]||!g.ready[1]
export const home=(s:Side,p:Point)=>inBoard(p)&&(s?p.y<5:p.y>=7)
export function initial(deployed=false):Game{
 const start=[[0,5,7],[1,2,7],[1,9,7],[4,3,8],[4,8,8],[2,1,9],[2,10,9],[5,3,11],[5,7,11],[3,5,10],[0,4,9],[0,7,9]]
 const units=([0,1] as const).flatMap(s=>start.map(([kind,x,y],i)=>({id:s*army+i,kind,side:s,hp:roster[kind].hp,...(s?flip({x,y}):{x,y}),moved:false,hit:false,slow:false})))
 return {rules:2,units,fields:[],side:0,turn:1,ap:2,winner:null,step:0,ready:[deployed,deployed],used:[],free:{trap:true,ward:true},log:[{side:0,type:'start',turn:1,text:'Battle started. Defeat the enemy Guardian to win.'}]}
}
export const layout=(g:Game,s:Side)=>g.units.filter(u=>u.side===s).map(({x,y})=>({x,y}))
export function arrange(g:Game,s:Side,places:Point[],lock=false):Game|null{
 if(g.ready[s]||!Array.isArray(places)||places.length!==army||!places.every(p=>home(s,p))||new Set(places.map(sq)).size!==army)return null
 const next=structuredClone(g)
 places.forEach(({x,y},i)=>Object.assign(next.units[s*army+i],{x,y}))
 next.ready[s]=lock
 return next
}
// The hidden layout must never leave the server during deployment.
export function visible(g:Game,s:Side):Game{
 if(!setup(g))return g
 return {...g,units:g.units.map(u=>u.side===s?u:{...u,x:-100,y:-100})}
}
const cross=(a:Point,b:Point,p:Point)=>(b.x-a.x)*(p.y-a.y)-(p.x-a.x)*(b.y-a.y)
function on(a:Point,b:Point,p:Point){return !cross(a,b,p)&&(p.x-a.x)*(p.x-b.x)<=0&&(p.y-a.y)*(p.y-b.y)<=0}
function intersects(a:Point,b:Point,c:Point,d:Point){
 return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)
}
export function inside(poly:Point[],p:Point){
 let hit=false
 for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length]
   if(on(a,b,p))return false
   if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit
 }
 return hit
}
export const vertices=(g:Game,f:Field)=>f.anchors.map(id=>g.units[id])
export const linked=(g:Game,u:Unit)=>g.fields.some(f=>f.anchors.includes(u.id))
export const affected=(g:Game,u:Unit,mode:Field['mode'])=>g.fields.some(f=>f.mode===mode&&(f.side===u.side)===(mode==='ward')&&inside(vertices(g,f),u))
export const keyOf=(a:number[])=>[...a].sort((x,y)=>x-y).join('-')
export const fieldCost=(g:Game,m:Field['mode'])=>g.free[m]?0:1
export const power=(g:Game,f:Field)=>50+10*(f.anchors.length-3)
export const wardPct=(f:Field)=>20+5*(f.anchors.length-3)
export const targets=(g:Game,f:Field)=>{const v=vertices(g,f);return g.units.filter(u=>u.hp>0&&(u.side===f.side)===(f.mode==='ward')&&inside(v,u))}
const onEdge=(a:Point[],p:Point)=>a.some((u,i)=>on(u,a[(i+1)%a.length],p))
export function shapeError(g:Game,f:Field){
 if(!Array.isArray(f.anchors)||f.anchors.length<3||f.anchors.length>army)return 'Select 3–12 allies in order around the perimeter.'
 if(!f.anchors.every(Number.isInteger))return 'Invalid corner.'
 const a=vertices(g,f),n=a.length
 if(new Set(a).size!==n||a.some(u=>!u||u.side!==g.side||u.hp<=0))return 'Select distinct living allies.'
 const key=keyOf(f.anchors)
 if(f.mode==='trap'&&g.used.includes(key))return 'This group has already trapped this turn.'
 if(f.mode==='ward'&&g.fields.some(h=>h.mode==='ward'&&keyOf(h.anchors)===key))return 'This group already holds a ward.'
 for(let i=0;i<n;i++){
  const p=a[i],q=a[(i+1)%n]
  if(Math.hypot(p.x-q.x,p.y-q.y)>5)return sq(p)+' to '+sq(q)+' exceeds 5 squares.'
  if(!cross(p,q,a[(i+2)%n]))return 'Each corner must change direction.'
  for(let j=i+2;j<n;j++)if(!(i===0&&j===n-1)&&intersects(p,q,a[j],a[(j+1)%n]))return 'Edges cannot cross.'
  const block=g.units.find(u=>u.hp>0&&u.side!==f.side&&on(p,q,u))
  if(block)return 'Enemy on '+sq(block)+' blocks the edge.'
 }
 if(!targets(g,f).length)return f.mode==='trap'?'Enclose at least one enemy.':'Enclose at least one ally.'
 return ''
}
export const ownFields=(g:Game,u:Unit)=>g.fields.filter(f=>f.side===u.side&&inside(vertices(g,f),u))
export function protection(g:Game,t:Unit,from?:Point){
 let ratio=1
 for(const f of g.fields)if(f.side===t.side&&f.mode==='ward'){
  const bounds=vertices(g,f)
  if(inside(bounds,t)&&!(from&&inside(bounds,from)))ratio*=1-wardPct(f)/100
 }
 return 1-ratio
}
export const stronger=[2,0,5,4,3,1]
export const matchup=(a:number,b:number)=>stronger[a]===b?1.5:stronger[b]===a?.75:1
export function damage(g:Game,t:Unit,amount:number,attacker?:Unit){
 const multiplier=attacker?matchup(attacker.kind,t.kind):1
 return Math.max(1,Math.round(amount*multiplier*(1-protection(g,t,attacker))))
}
export const hitPower=(g:Game,u:Unit,t:Unit)=>damage(g,t,roster[u.kind].atk,u)
export const canHit=(u:Unit,t:Unit)=>!!u&&!!t&&u.side!==t.side&&!u.hit&&u.hp>0&&t.hp>0&&dist(u,t)<=roster[u.kind].range
export function reach(g:Game,u:Unit){
 return Math.max(1,Number(roster[u.kind].move)+(ownFields(g,u).length?1:0)-(u.slow?1:0))
}
// A leap cannot cut through the outside of a concave prison and land back inside.
function contained(g:Game,u:Unit,p:Point){
 for(const f of g.fields)if(f.side!==u.side&&f.mode==='trap'){
  const a=vertices(g,f)
  if(inside(a,u)&&(!inside(a,p)||a.some((v,i)=>intersects(v,a[(i+1)%a.length],u,p))))return false
 }
 return true
}
export function canMove(g:Game,u:Unit,p:Point,m:Motion='move',via?:number){
 if(!u||u.hp<=0||!inBoard(p)||linked(g,u)||at(g,p)||!contained(g,u,p))return false
 const dx=Math.abs(p.x-u.x),dy=Math.abs(p.y-u.y),d=Math.max(dx,dy)
 if(m==='shift'){
  if(d!==1||!Number.isInteger(via))return false
  const f=g.fields[via!]
  if(!f||f.side!==u.side||f.shifted)return false
  const a=vertices(g,f)
  return inside(a,u)&&inside(a,p)
 }
 if(u.moved)return false
 if(m==='travel'){
  if(u.kind===3)return false
  return ownFields(g,u).some(f=>f.mode==='ward'&&g.fields.some(h=>h!==f&&h.side===u.side&&h.mode==='ward'&&f.anchors.some(id=>h.anchors.includes(id))&&inside(vertices(g,h),p)))
 }
 if(u.kind===4)return dx*dy===2
 const limit=reach(g,u)
 if(u.kind===1)return dx===dy?d<=limit:(!dx||!dy)&&d<=Math.max(1,limit-1)
 if(d>limit||dx&&dy&&(dx!==dy||u.kind!==2&&u.kind!==3))return false
 for(let i=1;i<d;i++){
  const mid={x:u.x+i*Math.sign(p.x-u.x),y:u.y+i*Math.sign(p.y-u.y)}
  if(at(g,mid)||g.fields.some(f=>f.side!==u.side&&f.mode==='ward'&&onEdge(vertices(g,f),mid)))return false
 }
 return d>0
}
const log=(g:Game,text:string,type:Entry['type'],side=g.side)=>{g.log=[{text,type,turn:g.turn,side},...g.log].slice(0,80)}
function breakLinks(g:Game,u:Unit){
 const n=g.fields.length
 g.fields=g.fields.filter(f=>!f.anchors.includes(u.id))
 if(n>g.fields.length)log(g,'Broke '+(n-g.fields.length)+' formation(s) at '+sq(u)+'.','break')
}
function place(g:Game,u:Unit,p:Point){
 u.x=p.x;u.y=p.y
 const n=g.fields.length
 g.fields=g.fields.filter(f=>f.side===u.side||f.mode!=='ward'||!onEdge(vertices(g,f),u))
 if(g.fields.length<n)log(g,name(u)+' broke a ward at '+sq(p)+'.','break')
}
function wound(g:Game,u:Unit,dmg:number,source:string){
 u.hp=Math.max(0,u.hp-dmg)
 log(g,source+' hit '+name(u)+' at '+sq(u)+' for '+dmg+'.','hit')
 if(!u.hp){breakLinks(g,u);log(g,name(u)+' fell at '+sq(u)+'.','kill',u.side);if(u.kind===3)g.winner=enemy(u.side)}
}
function finish(g:Game){
 if(g.winner===null&&!g.units.some(u=>u.hp>0&&u.kind!==3)){
   g.winner='draw';log(g,'Only the Guardians remain.','end')
 }
 return g
}
function end(g:Game){
 for(const u of g.units)if(u.side===g.side)u.slow=false
 g.side=enemy(g.side);g.turn++;g.ap=3;g.free={trap:true,ward:true};g.used=[]
 g.fields=g.fields.filter(f=>f.side!==g.side||f.mode==='ward')
 for(const f of g.fields)if(f.side===g.side)f.shifted=false
 for(const u of g.units)if(u.side===g.side&&u.hp>0){
  u.moved=false;u.hit=false
  if(u.kind===2&&u.hp<roster[u.kind].hp&&affected(g,u,'ward')){
   const heal=Math.min(10,roster[u.kind].hp-u.hp)
   u.hp+=heal;log(g,name(u)+' healed '+heal+' HP at '+sq(u)+'.','field')
  }
 }
}
export function act(prev:Game,c:Command):Game|null{
 if(prev.winner!==null||!c||setup(prev))return null
 const g=structuredClone(prev)
 g.step++
 if(c.type==='resign'){g.winner=enemy(g.side);log(g,'Resigned the duel.','end');return g}
 if(c.type==='end'){end(g);return g}
 if(c.type==='dissolve'){
  const f=g.fields[c.index]
  if(!Number.isInteger(c.index)||!f||f.mode!=='ward'||f.side!==g.side)return null
  g.fields.splice(c.index,1);log(g,'Ward dissolved at '+sq(g.units[f.anchors[0]])+'.','break');return g
 }
 if(c.type==='field'){
   if(c.mode!=='trap'&&c.mode!=='ward')return null
   const f:Field={mode:c.mode,anchors:c.anchors,side:g.side}
   const cost=fieldCost(g,f.mode)
   if(cost>g.ap||shapeError(g,f))return null
   g.ap-=cost;g.free[f.mode]=false
   g.fields.push(f)
   const group=targets(g,f)
   if(f.mode==='trap'){
    g.used.push(keyOf(f.anchors))
    // Compute all hits before destroying any linked wards.
    const hits=group.map(t=>damage(g,t,power(g,f)))
    log(g,'Trap cast on '+group.map(sq).join(', ')+'.','field')
    group.forEach((u,i)=>wound(g,u,hits[i],'Trap'))
   }else log(g,'Ward raised · '+wardPct(f)+'% at '+group.map(sq).join(', ')+'.','field')
   return finish(g)
 }
 if(c.type!=='move'&&c.type!=='shift'&&c.type!=='travel'&&c.type!=='hit')return null
 const u=g.units[c.id]
 if(!Number.isInteger(c.id)||!u||u.side!==g.side||u.hp<=0||(!g.ap&&c.type!=='shift'))return null
 if(c.type==='hit'){
  const t=g.units[c.target]
  if(!Number.isInteger(c.target)||!canHit(u,t))return null
  u.hit=true;wound(g,t,hitPower(g,u,t),name(u))
  if(t.hp&&u.kind===0&&t.kind!==4)t.slow=true
  if(t.hp&&u.kind===5&&t.kind!==3){
   const p={x:t.x+Math.sign(t.x-u.x),y:t.y+Math.sign(t.y-u.y)}
   if(inBoard(p)&&!at(g,p)&&contained(g,t,p)){
    breakLinks(g,t);place(g,t,p);log(g,'Pushed '+name(t)+' to '+sq(t)+'.','move')
   }
  }
 }else{
  if(!canMove(g,u,c,c.type,c.via))return null
  const verb=c.type==='shift'?' shifted ':c.type==='travel'?' travelled ':' moved '
  if(c.type==='shift')g.fields[c.via!].shifted=true
  else u.moved=true
  log(g,name(u)+verb+sq(u)+' → '+sq(c)+'.','move')
  place(g,u,c)
 }
 if(c.type!=='shift')g.ap--
 return finish(g)
}

// Search small formations for suggestions and computer tactics. Human designs may use all twelve.
export function suggest(g:Game,mode:Field['mode'],selected=-1,quads=true){
 const allies=g.units.filter(u=>u.hp&&u.side===g.side)
 const possible=g.units.filter(u=>u.hp&&(u.side===g.side)===(mode==='ward'))
 let best:Field|undefined,score=-Infinity
 const near=(a:Unit,b:Unit)=>Math.hypot(a.x-b.x,a.y-b.y)<=5
 function consider(poly:Unit[]){
  const occupants=possible.filter(t=>inside(poly,t))
  if(!occupants.length)return
  const f:Field={side:g.side,mode,anchors:poly.map(u=>u.id)}
  let value=f.anchors.includes(selected)?12:0
  for(const t of occupants){
   value+=t.kind===3?100:25
   if(mode==='trap'){
     if(t.hp<=damage(g,t,power(g,f)))value+=42
     value+=poly.length*2
   }else if(affected(g,t,'ward'))value-=10
  }
  if(value>score&&!shapeError(g,f)){score=value;best=f}
 }
 for(const a of allies)for(const b of allies)if(b.id>a.id&&near(a,b))
  for(const c of allies)if(c.id>a.id&&b!==c&&near(b,c)){
    if(c.id>b.id&&near(c,a))consider([a,b,c])
    if(quads)for(const d of allies)if(d.id>b.id&&d!==c&&near(c,d)&&near(d,a))consider([a,b,c,d])
  }
 return best
}
export function think(g:Game):Command{
 const mine=g.units.filter(u=>u.hp&&u.side===g.side),foes=g.units.filter(u=>u.hp&&u.side!==g.side)
 const king=foes.find(u=>u.kind===3)!,lion=mine.find(u=>u.kind===3)!
 let result:Command={type:'end'},best=-10
 function score(value:number,c:Command){if(value>best){best=value;result=c}}
 if(g.free.trap||g.ap){
  const trap=suggest(g,'trap')
  if(trap){
   const victims=targets(g,trap)
   score((g.free.trap?170:54)+25*victims.length+(victims.includes(king)?150:0),{type:'field',...trap})
  }
 }
 const wards=g.fields.filter(f=>f.side===g.side&&f.mode==='ward')
 if(g.free.ward&&!affected(g,lion,'ward')&&wards.length<2&&foes.some(u=>dist(u,lion)<=5)){
  const ward=suggest(g,'ward',-1,false)
  if(ward&&targets(g,ward).includes(lion))score(38,{type:'field',...ward})
 }
 for(const u of mine){
  const range=roster[u.kind].range
  if(g.ap&&!u.hit)for(const t of foes)if(canHit(u,t)){
    const dmg=hitPower(g,u,t),kill=dmg>=t.hp
    score(65+dmg+(kill?80:0)+(t===king?kill?999:115:0)+(linked(g,t)&&(kill||u.kind===5)?110:0),{type:'hit',id:u.id,target:t.id})
  }
  if(linked(g,u))continue
  const fields=ownFields(g,u)
  const step=fields.find(f=>!f.shifted)
  const travel=u.kind!==3&&wards.length>1&&fields.some(f=>f.mode==='ward')
  if(!step&&(!g.ap||u.moved))continue
  for(const p of tiles){
   let type:Motion|undefined
   const via=step?g.fields.indexOf(step):undefined
   if(step&&dist(p,u)===1&&canMove(g,u,p,'shift',via))type='shift'
   else if(g.ap&&!u.moved){
    if(dist(p,u)<=4&&canMove(g,u,p))type='move'
    else if(travel&&canMove(g,u,p,'travel'))type='travel'
   }
   if(!type)continue
   const saving=type==='shift'
   const danger=foes.filter(t=>dist(p,t)<=roster[t.kind].range).reduce((v,t)=>v+roster[t.kind].atk,0)
   const victims=foes.filter(t=>dist(p,t)<=range)
   const attack=g.ap>(saving?0:1)&&!u.hit&&victims.length?victims.includes(king)?125:47:0
   const intercept=foes.some(t=>dist(t,lion)<=3&&victims.includes(t))
   const breach=g.fields.some(f=>f.mode==='ward'&&f.side!==g.side&&onEdge(vertices(g,f),p))
   const advance=dist(u,king)-dist(p,king)
   const value=u===lion?-90-danger+Math.min(...foes.map(t=>dist(p,t)))*7:advance*9+attack+(intercept?17:0)-danger*(g.ap===1?.36:.14)+(breach?35:0)+4-dist(p,king)*.6
   if(!saving||value>5)score(value+(saving?12:0),{type,id:u.id,...p,via})
  }
 }
 if(best<0&&wards.length&&g.ap&&g.free.ward) return {type:'dissolve',index:g.fields.indexOf(wards[0])}
 return result
}
