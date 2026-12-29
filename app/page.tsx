'use client'
import {useEffect,useState,useRef,type ReactNode} from 'react'
import {BookOpen,Volume2,VolumeX,Settings,ScrollText,Swords,Crown,Shield,Heart,Footprints,Crosshair,Users,ChevronRight,Copy,Check,X,Undo2,Plus,Globe2,Lock,Triangle,Flame,Snowflake,Leaf,Sun,Moon,Zap,Star,Flag,Monitor,Expand,Minimize,Sparkles,EyeOff,Bookmark,History,RotateCcw,Layers,ArrowLeftRight,CheckCircle2} from 'lucide-react'
import {act,initial,think,affected,at,canMove,canHit,enemy,inBoard,linked,roster,sq,tiles,name,vertices,targets,power,shapeError,damage,suggest,army,layout,arrange,visible,setup,home,flip,fieldCost,protection,hitPower,matchup,stronger,ownFields,wardPct,startAP,type Motion,type Game,type Unit,type Field,type Command,type Point,type Side} from './engine'
import {roomRequest,type Room} from './net'
import {art} from './art'
import {chime} from './sounds'

type Mode='cpu'|'local'|'online'
type Popup='rules'|'menu'|'new'|'online'|'waiting'|'log'|'resign'|'won'|'handoff'|'fields'|null
type Draft={mode:Field['mode'],anchors:number[]}
const saveKey='veilcrest:game:v2'
const elements=[Snowflake,Flame,Leaf,Sun,Moon,Zap]
const hues=['#8fe7ff','#ff9776','#96eb97','#ffdb8c','#d79afa','#f9ca75']
const events={start:Flag,move:Footprints,hit:Swords,field:Triangle,break:Zap,end:Flag,kill:Star}

function Portrait({kind}:{kind:number}){
 const src=art[roster[kind].name]
 if(src)return <span className="portrait" style={{backgroundImage:'url('+src+')',backgroundSize:'cover',backgroundPosition:'center'}}/>
 return <span className="portrait" style={{backgroundPosition:(kind%3)*50+'% '+(kind>2?100:0)+'%'}}/>
}
function Runes(){return <span className="runes" aria-hidden><i/><i/><i/><i/></span>}
function GameLog({game,full=false}:{game:Game,full?:boolean}){
 return <div className={'loglist '+(full?'full':'')} aria-live="polite">
 {game.log.map((l,i)=>{
  const Icon=events[l.type]
  return <div className="entry" key={game.log.length-i+'-'+l.text+'-'+l.turn}>
   {(i===0||game.log[i-1].turn!==l.turn)&&<div className="turnLabel">Turn {l.turn}</div>}
   <div className={'event team'+l.side}><Icon size={16}/><span>{l.text}</span></div>
  </div>})}
 </div>
}
function Player({g,side,label,cpu}:{g:Game,side:Side,label:string,cpu:boolean}){
 const guardian=g.units[9+side*army],count=g.units.filter(u=>u.side===side&&u.hp>0).length
 return <section className={'player panel team'+side+((setup(g)?g.ready[side]:g.side===side)?' current':'')}>
  <div className="profile"><div className="face"/><div className="ptext"><h2>{label}{cpu&&<small>AI</small>}</h2>
  <div className="count"><Users size={15}/>{count} / 12 creatures</div></div></div>
  <div className="hptext"><Crown size={16}/> Guardian <b>{guardian.hp} <span>/ 200</span></b></div>
  <div className="bar"><div style={{width:guardian.hp/2+'%'}}/></div>
 </section>
}
function Board({g,selection,interactive,field,onPick,reverse,fx,deployer,motion,via,picked}:{deployer:Side,motion:Motion,via?:number,picked:boolean,g:Game,selection:number,interactive:boolean,field:Field|null,onPick:(p:Point)=>void,reverse:boolean,fx:Record<number,number>}){
 const unit=g.units[selection],point=(p:Point)=>reverse?{x:11-p.x,y:11-p.y}:p
 const deploying=setup(g), canPlay=interactive&&(g.ap>0||motion==="shift")&&!field&&unit?.side===g.side&&unit.hp>0
 const show=(u:Unit)=>u.side===g.side
 const path=(f:Field)=>vertices(g,f).map(u=>{const p=point(u);return (p.x+.5)*100+','+(p.y+.5)*100}).join(' ')
 return <div className="boardShell">
  <Runes/>
  <div className="board">
   <div className="tiles">
    {tiles.map((view,i)=>{
     const p=point(view),u=at(g,p),own=deploying&&home(deployer,p),canGo=!deploying&&canPlay&&canMove(g,unit,p,motion,via),strike=!deploying&&motion==="move"&&canPlay&&u&&canHit(unit,u),sel=u&&selection===u.id&&!field
     const hint=canGo?'Move to ':strike?'Attack '+name(u!)+' for '+hitPower(g,unit,u!)+' · ':u?name(u)+' · '+u.hp+' HP · ':''
     return <button key={i} disabled={deploying&&!own} className={'tile '+(own?'deployTile ':'')+(own&&picked&&!u?'landing ':'')+((p.x+p.y)%2?'dark':'light')+(sel?' selected':'')+(canGo?' legal':'')+(strike?' strike':'')+(field&&u&&show(u)?' free':'')} title={hint+sq(p)} aria-label={hint+sq(p)} onClick={()=>onPick(p)}>
      {view.x===0&&<span className="rank">{12-p.y}</span>}{view.y===11&&<span className="file">{'ABCDEFGHIJKL'[p.x]}</span>}
      {canGo&&<i className={motion}/>}{strike&&<span className="strikePulse"/>}
     </button>
    })}
   </div>
   <svg className="gridart" viewBox="0 0 1200 1200" aria-hidden>
    <g transform="translate(600 600)" fill="none" stroke="#9fcbcd" opacity=".16" strokeWidth="2">
     <circle r="137"/><circle r="143"/><circle r="99"/><circle r="49"/>
     {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+45*i+')'}><path d={i%2?'M-22 -39 0 -112 22 -39 0 -58Z':'M-26 -40 0 -177 26 -40 0 -68Z'}/><path d="M0 -47V-97 M-6 -123 0 -132 6 -123 0 -114Z"/></g>)}
     <path d="M0 -32 25 0 0 32 -25 0Z"/>
    </g>
    {[...g.fields,...field?[field]:[]].map((f,i)=>{
      const color=f===field?(f.mode==='ward'?'#82ffe7':'#ffcb66'):f.side===1?(f.mode==='ward'?'#fd88cd':'#ff7367'):(f.mode==='ward'?'#59ebcf':'#ffc267'),s=path(f)
      return <g key={i} className={f.mode+' shape'} stroke={color} strokeLinejoin="round" strokeWidth={5} strokeDasharray={f===field?'14 9':'none'}>
       {f.anchors.length>2?<polygon points={s} fill={color} fillOpacity={f===field?.26:.14}/>:<polyline points={s} fill="none"/>}</g>
    })}
   </svg>
   {deploying&&<div className="veil"><div><EyeOff size={21}/>Rival positions hidden</div></div>}
   {g.units.map(u=>{
    const p=point(u),index=field?.anchors.indexOf(u.id)??-1,trap=affected(g,u,'trap'),ward=affected(g,u,'ward')
    if(!inBoard(u)||!u.hp&&!fx[u.id])return null
    return <div aria-hidden key={u.id} className={'piece team'+u.side+(u.id===selection&&!field?' chosen':'')+(index>=0?' anchor':'')+(field&&!show(u)?' subdued':'')+(!u.hp?' dead':'')} style={{transform:'translate('+p.x*100+'%, '+p.y*100+'%)'}}>
     <div className="coin"><Portrait kind={u.kind}/></div>
     {u.kind===3&&<Crown className="crown" fill="#e9b84d"/>}
     <div className="miniBar"><div style={{width:100*u.hp/roster[u.kind].hp+'%'}}/></div>
     {(trap||ward)&&<span className={'state '+(trap?'locked':'')} >{trap?<Lock/>:<Shield/>}</span>}
     {!field&&linked(g,u)&&<span className="pin"/>}
     {index>=0&&<b className="order">{index+1}</b>}
     {!!fx[u.id]&&<div className="dmg" key={g.step}>−{fx[u.id]}</div>}
    </div>
   })}
  </div>
 </div>
}

function Stats({u,game}:{u:Unit,game:Game}){
 const data=roster[u.kind],El=elements[u.kind]
 const status=[affected(game,u,'trap')?'Trapped inside':null,linked(game,u)?'Holding position':null,affected(game,u,'ward')?'Ward −'+Math.round(protection(game,u)*100)+'%':null,u.slow?'Slowed':null,u.side===game.side&&u.moved?'Moved':null,u.side===game.side&&u.hit?'Attacked':null].filter(Boolean).join(' · ')
 return <>
   <div className="art"><Portrait kind={u.kind}/><span className="pos">{sq(u)}</span>
    <div className="name"><h1>{data.name}</h1><div style={{color:hues[u.kind]}}><El size={17}/>{data.element}<i/> <span>{data.role}</span></div></div>
   </div>
   <div className="info">
    <div className="health"><Heart size={16} fill="currentColor"/><div className="bar"><div style={{width:(100*u.hp/data.hp)+'%'}}/></div><b>{u.hp} <span>/ {data.hp}</span></b></div>
    <div className="stats">{[[Swords,data.atk,'Attack'],[Footprints,data.move,'Move'],[Crosshair,data.range,'Range']].map(([Icon,n,label]:any)=><div key={label}><b><Icon size={17}/>{n}</b>{label}</div>)}</div>
    <div className="travel" title={data.travel}>{status||data.travel}</div>
   </div>
 </>
}
function Dialog({title,children,close}:{title:string,children:ReactNode,close:()=>void}){
 const root=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=root.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={root} className="dialog panel" aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===root.current)close()}}>
  <div className="dialogContent"><div className="dialogTitle"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X size={21}/></button></div>{children}</div>
 </dialog>
}
function Rules({tab,setTab}:{tab:number,setTab:(n:number)=>void}){
 return <>
  <div className="tabs">{['Play','Formations','Travel','Creatures'].map((label,i)=><button key={i} className={tab===i?'active':''} onClick={()=>setTab(i)}>{label}</button>)}</div>
  {tab===0?<div className="copy">
   <h3><Crown/>Defeat the opposing Guardian</h3><p>Each side has the same 12 creatures. Reduce the crowned lion to 0 HP to win. If only the two Guardians remain, the match is a draw, regardless of HP.</p>
   <h3><EyeOff/>Deploy in secret</h3><p>Keep the default layout or select a creature, then tap its destination in your five rows. Tap another creature to swap. Positions are revealed after both teams lock in.</p>
   <h3><Footprints/>Spend action points</h3><p>Blue starts with 2 AP. Every later turn has 3 AP. Tap an ally, then a cyan dot to move or a red target to strike. Each costs 1 AP. Every creature can move once and attack once per turn, in either order. Range includes diagonals.</p>
   <h3><Sparkles/>Two separate bonuses</h3><p>Your first trap and first ward each cost 0 AP, even at zero AP. Additional casts cost 1 AP each. End your turn manually. Unused points and bonuses expire. There is no clock.</p>
   <button className="blueBtn" onClick={()=>setTab(1)}>Learn formations</button>
  </div>:tab===1?<div className="copy">
   <h3><Triangle/>Trace a perimeter</h3><p>Choose Form trap or ward. Pick 3–12 allies in order. The last joins the first. Each edge must be at most 5 squares long in a straight line. No crossings, flat corners or enemies directly on an edge. Tap a corner again to remove it.</p>
   <h3><Lock/>Trap</h3><p>All enemies strictly inside take 50 damage immediately, plus 10 per corner beyond three. Wards reduce this damage. Different groups can hit the same target. You can use the same group for only one trap per turn, in any order.</p>
   <p>Survivors can move inside, attack and build counter-formations with allies outside. They cannot cross or jump out. The trap expires at the start of its owner’s next turn, dealing no further damage.</p>
   <h3><Shield/>Ward</h3><p>Allies strictly inside take 20% less damage, plus 5 percentage points per additional corner. Wards multiply together. Two 30% wards reduce damage by 51%. A direct attacker inside bypasses that ward.</p>
   <p>Wards last until broken or dissolved in Active formations. Landing on an enemy ward edge breaks it. With the default Blue layout, try F5, D1 and H1.</p>
   <h3><Zap/>Shared corners</h3><p>Corners can attack and join other formations but cannot move. Defeating or pushing a corner breaks every shape using it.</p>
  </div>:tab===2?<div className="copy">
   <h3><Footprints/>Extra reach</h3><p>Start a move inside a friendly trap or ward to gain one extra square of reach. The bonus does not stack. Nightveil keeps its exact knight leap.</p>
   <h3><Sparkles/>Free reposition</h3><p>Each friendly formation grants one free adjacent step per turn shared by all allies inside it. Stay inside. This step is separate from the normal move. Select an ally and open Active formations to choose the source.</p>
   <h3><ArrowLeftRight/>Ward travel</h3><p>Wards sharing a corner connect. An ally strictly inside one can spend its normal move and 1 AP to land on an empty tile inside a directly linked ward. It can still attack. No chained jumps, Guardian travel or escaping a trap.</p>
  </div>:<div className="guide">
   <p>Direct hits use ×1.5 against the listed element, ×0.75 in reverse and ×1 otherwise. Light and Shadow both deal ×1.5 to each other. Traps ignore elements.</p>
   {roster.map((r,i)=><div key={r.name}><div className="thumb"><Portrait kind={i}/></div><div><b>{r.name} · {r.element}</b><p>{r.travel}</p><small>{r.hp} HP · {r.atk} attack · {r.range} range<br/>×1.5 vs {roster[stronger[i]].element}</small></div></div>)}
  </div>}
 </>
}
export default function Page(){
 const [game,setGame]=useState<Game>(()=>initial()),[mode,setMode]=useState<Mode>('cpu'),[sound,setSound]=useState(true)
 const [selected,setSelected]=useState(0),[draft,setDraft]=useState<Draft|null>(null),[popup,setPopup]=useState<Popup>(null)
 const [notice,tell]=useState(''),[fx,setFx]=useState<Record<number,number>>({}),[loaded,setLoaded]=useState(false)
 const [room,setRoom]=useState<Room|null>(null),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false)
 const [rule,setRule]=useState(0),[expanded,setExpanded]=useState(false)
 const [motion,setMotion]=useState<Motion>('move'),[via,setVia]=useState<number>()
 const [working,setWorking]=useState<Point[]|null>(null),[picked,setPicked]=useState(false)
 const [saved,setSaved]=useState<Point[]|null>(null)
 const prev=useRef(game),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const online=mode==='online',deploying=setup(game),ai=!deploying&&mode==='cpu'&&game.side===1,won=game.winner!==null
 const me:Side=online&&room?room.side:0
 const deployer:Side=mode==='local'&&game.ready[0]?1:me
 const shown=deploying?visible(working?arrange(game,deployer,working)??game:game,deployer):game
 const wait=deploying&&game.ready[deployer]
 const playable=!deploying&&!won&&!ai&&(!online||!!room?.ready&&room.side===game.side)&&!busy
 const active=playable&&game.ap>0
 const unit=deploying?shown.units[shown.units[selected]?.side===deployer?selected:deployer*army]:(game.units[selected]?.hp?game.units[selected]:game.units.find(u=>u.side===game.side&&u.hp>0)??game.units[0])
 const field:Field|null=draft?{...draft,side:game.side}:null
 const problem=field?shapeError(game,field):''
 const label=(s:Side)=>mode==='local'?s?'Red':'Blue':s===me?'You':online?'Rival':'Vesper'
 const turnText=deploying?wait?'Waiting for rival':mode==='local'?label(deployer)+' team':'Position your team':won?'Duel over':mode==='local'?label(game.side)+'’s turn':ai?'Vesper’s turn':online&&me!==game.side?'Rival’s turn':'Your turn'
 function hint(t:string){tell(t);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>tell(''),3500)}
 function open(p:Popup){setError('');setCopied(false);setPopup(p)}
 function leave(){open(null)}
 function reset(){setMotion('move');setVia(undefined);setDraft(null);setPicked(false);tell('')}
 function start(m:Mode,r:Room|null=null){
  const g=r?.game??initial()
  setRoom(r);setMode(m);setGame(g);prev.current=g;setSelected((r?.side??0)*army);reset();setWorking(null);setFx({})
  open(g.winner!==null?'won':r&&!r.ready?'waiting':null)
 }
 function receive(r:Room){
  setRoom(r);setGame(r.game)
  if(r.ready)setPopup(p=>p==='waiting'?null:p)
 }
 async function connect(action:'create'|'join',id=code){
  setBusy(true);setError('')
  try{start('online',await roomRequest(action,id))}
  catch(e:any){setError(e.message);setPopup('online');sessionStorage.removeItem('last-veilcrest-room')}
  finally{setBusy(false)}
 }
 useEffect(()=>{
  try{
   const snapshot=localStorage.getItem(saveKey)
   if(snapshot){
    const s=JSON.parse(snapshot)
    if(s.game?.rules===2&&s.game?.units?.length===army*2&&['local','cpu'].includes(s.mode)){
      setMode(s.mode);prev.current=s.game;setGame(s.game);setSelected(s.mode==='local'?s.game.side*army:0)
      if(s.mode==='local'&&setup(s.game)&&s.game.ready[0])open('handoff')
    }
   }
   const current=new URLSearchParams(location.search).get('room')?.toUpperCase()||sessionStorage.getItem('last-veilcrest-room')
   if(current){
    setCode(current)
    if(sessionStorage.getItem('veilcrest-seat-'+current))void connect('join',current)
    else open('online')
    window.history.replaceState(null,'',location.pathname)
   }
   setSound(localStorage.getItem('veilcrest-sound')!=='off')
  }catch{}
  setLoaded(true)
  const changed=()=>setExpanded(!!document.fullscreenElement)
  document.addEventListener('fullscreenchange',changed)
  return ()=>document.removeEventListener('fullscreenchange',changed)
 },[])
 useEffect(()=>{
  if(!loaded)return
  try{
   if(!online)localStorage.setItem(saveKey,JSON.stringify({game,mode}))
   if(room)sessionStorage.setItem('last-veilcrest-room',room.code)
   else if(!busy)sessionStorage.removeItem('last-veilcrest-room')
   localStorage.setItem('veilcrest-sound',sound?'on':'off')
  }catch{}
 },[game,mode,sound,loaded,room,busy])
 const preset='veilcrest:formation:'+deployer
 useEffect(()=>{
  try{const a=JSON.parse(localStorage.getItem(preset)??'null');setSaved(arrange(initial(),deployer,a)?a:null)}catch{setSaved(null)}
 },[preset])
 useEffect(()=>{
  if(!room||won||busy)return
  let quit=false,running=false
  const poll=async()=>{
   if(document.hidden||running)return
   running=true
   try{const r=await roomRequest('poll',room.code);if(!quit&&r.version>room.version)receive(r)}
   catch(e:any){if(!quit)hint(e.message)}
   finally{running=false}
  }
  const t=setInterval(poll,!deploying&&game.side===room.side?6500:1800)
  return ()=>{quit=true;clearInterval(t)}
 },[room,won,busy])
 useEffect(()=>{
  const before=prev.current;prev.current=game
  if(before===game)return
  if(setup(before)){
    if(!setup(game)){setSelected(me*army);setWorking(null);reset();chime('end',sound)}
    return
  }
  const changed:Record<number,number>={}
  game.units.forEach(u=>{const diff=before.units[u.id].hp-u.hp;if(diff>0)changed[u.id]=diff})
  setFx(changed)
  if(game.side!==before.side){
    reset()
    if(mode==='local'||game.side===me)setSelected(game.units.find(u=>u.side===game.side&&u.hp>0)?.id??0)
  }
  if(won){open('won');chime('win',sound)}
  else chime(Object.keys(changed).length?'hit':game.side!==before.side?'end':game.log[0].type,sound)
  const t=setTimeout(()=>setFx({}),780)
  return ()=>clearTimeout(t)
 },[game])
 useEffect(()=>{
  if(!loaded||!ai||won||popup)return
  const t=setTimeout(()=>{const c=think(game);if('id' in c)setSelected(c.id);setGame(act(game,c)??act(game,{type:'end'})!)},750)
  return ()=>clearTimeout(t)
 },[game,ai,popup,won,loaded])
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!popup)reset()}
  window.addEventListener('keydown',onKey);return ()=>window.removeEventListener('keydown',onKey)
 },[popup])
 function saveLayout(){
  try{const a=layout(shown,deployer);localStorage.setItem(preset,JSON.stringify(a));setSaved(a);hint('Layout saved on this device.')}
  catch{hint('Storage unavailable on this device.')}
 }
 async function ready(){
  if(busy||wait)return
  const a=layout(shown,deployer)
  if(online&&room){
    setBusy(true)
    try{receive(await roomRequest('deploy',room.code,room.version,undefined,a));reset();setWorking(null)}
    catch(e:any){hint(e.message)}
    finally{setBusy(false)}
  }else{
   const next=arrange(game,deployer,a,true)
   if(!next)return hint('Place all 12 creatures on different squares in your five rows.')
   if(mode==='cpu')next.ready[1]=true
   if(mode==='local'&&deployer===0){open('handoff');setSelected(army)}
   setGame(next);reset();setWorking(null)
  }
 }
 async function send(c:Command){
  if(!playable)return
  const next=act(game,c);if(!next)return hint('That action is unavailable.')
  if(!online){reset();setGame(next)}
  else if(room){
   setBusy(true)
   try{receive(await roomRequest('move',room.code,room.version,c));reset()}
   catch(e:any){hint(e.message)}
   finally{setBusy(false)}
  }
 }
 function pick(p:Point){
  if(busy)return
  const u=at(shown,p)
  if(deploying){
   if(wait||!home(deployer,p))return
   if(!picked&&u){setSelected(u.id);setPicked(true);chime('select',sound);return}
   if(!picked)return hint('Select a creature first.')
   const a=layout(shown,deployer)
   if(u)a[u.id%army]={x:unit.x,y:unit.y}
   a[unit.id%army]=p;setWorking(a);setPicked(false);chime('move',sound);return
  }
  if(draft){
    if(!u||u.side!==game.side)return hint('Choose an allied creature as a corner.')
    const a=draft.anchors
    setDraft({...draft,anchors:a.includes(u.id)?a.filter(id=>id!==u.id):[...a,u.id]})
    chime('select',sound);return
  }
  if(playable&&game.side===unit.side){
    if(!u&&(active||motion==='shift')&&canMove(game,unit,p,motion,via)){void send({type:motion,id:unit.id,...p,via});return}
    if(u&&active&&motion==='move'&&canHit(unit,u)){void send({type:'hit',id:unit.id,target:u.id});return}
  }
  if(u){setSelected(u.id);reset();chime('select',sound)}
  else if(!playable)hint('Wait for your turn.')
  else if(motion!=='move')hint('Choose a glowing destination, or cancel.')
  else if(!game.ap)hint('No AP left. You can still use free actions.')
  else hint('Choose an ally, then a highlighted square or enemy.')
 }
 function beginField(){
   if(!playable)return
   reset()
   setDraft({anchors:unit.side===game.side?[unit.id]:[],mode:game.free.ward&&!game.free.trap?'ward':'trap'})
 }
 function movement(m:Motion,i?:number){leave();setMotion(m);setVia(i)}
 const jump=playable&&unit.side===game.side&&active&&game.fields.length>=2&&tiles.some(p=>canMove(game,unit,p,'travel'))
 const shifts=playable&&unit.side===game.side?game.fields.map((_,i)=>i).filter(i=>tiles.some(p=>canMove(game,unit,p,'shift',i))):[]
 const cost=field?fieldCost(game,field.mode):0
 const desc=field?problem||targets(game,field).map(u=>sq(u)+(field.mode==='trap'?' −'+damage(game,u,power(game,field)):'')).join(' · '):''
 const headerTitles={rules:'How to play',menu:'Settings',new:'New match',online:'Online duel',waiting:'Room code',log:'Battle log',resign:'Resign match?',fields:'Active formations',handoff:'Pass to Red',won:game.winner==='draw'?'Draw':mode==='local'?label(game.winner??0)+' wins':game.winner===me?'Victory':'Defeat'}
 const myTurn=playable&&!won
 const legend=deploying?wait?'Your layout is locked.':picked?'Choose a free square or swap with an ally.':'Select a creature to reposition it, or keep this layout.':field?'Select allies in order around the perimeter.':ai?'Vesper is taking a turn…':won?'The duel has ended.':!playable?'Waiting for your rival…':motion==='travel'?'Select a linked ward destination · 1 AP':motion==='shift'?'Choose a free adjacent step inside the formation.':!game.ap?'No AP left. Use free actions or end your turn.':unit.side!==game.side?'Inspecting a rival. Select an ally to act.':''
 return <div className={'scene '+(deploying?'setup':'playing')}>
  <div className="sky"/>
  <header>
   <div className="logo"><img src="/favicon.svg" alt=""/>Veilcrest</div>
   <div className="turn"><span>{deploying?'Deployment':'Turn '+game.turn}</span><i/><strong className={'team'+(deploying?deployer:game.side)}>{turnText}</strong></div>
   <nav>
    <button onClick={()=>{setRule(0);open('rules')}} aria-label="How to play" title="How to play"><BookOpen/><span>How to play</span></button><div/>
    <button className="icon" aria-label={sound?'Mute sound':'Enable sound'} title={sound?'Mute sound':'Enable sound'} onClick={()=>{chime('select',!sound);setSound(!sound)}}>{sound?<Volume2/>:<VolumeX/>}</button>
    <button className="icon" aria-label="Settings" title="Settings" onClick={()=>open('menu')}><Settings/></button>
   </nav>
  </header>
  <main>
   <aside className="leftRail">
    <div className="players">
     <Player g={game} side={enemy(me)} label={label(enemy(me))} cpu={mode==='cpu'}/>
     <div className="versus"><span/><Swords/><span/></div>
     <Player g={game} side={me} label={label(me)} cpu={false}/>
    </div>
    {deploying?<section className="panel prep">
     <h2><Layers size={19}/> Starting layout</h2>
     <div className="preset"><button disabled={wait||busy} onClick={()=>{setWorking(layout(initial(),deployer));reset();hint('Default positions restored.')}}><RotateCcw/>Reset</button>
     <button disabled={wait||busy} onClick={saveLayout}><Bookmark/>Save</button>
     <button disabled={!saved||wait||busy} onClick={()=>{setWorking(saved);reset();hint('Saved layout loaded.')}}><History/>Load</button></div>
     <p>Use the five rows nearest you. Both teams reveal their positions together.</p>
    </section>:<section className="panel log">
     <button className="logHead" onClick={()=>open('log')}><ScrollText size={19}/>Battle log<Expand size={15}/></button>
     <GameLog game={game}/>
    </section>}
    <button className="match" onClick={()=>open('new')}><Swords size={17}/>New match<ChevronRight size={16}/></button>
   </aside>
   <section className="battle">
    <Board g={shown} deployer={deployer} picked={picked} motion={motion} via={via} selection={unit.id} interactive={playable} field={field} onPick={pick} reverse={deploying?!!deployer:!!me} fx={fx}/>
    <div className="legend" aria-live="polite">{notice||legend||<><span><i/>Move</span><span><Crosshair size={15}/>Attack</span><span><Crown size={16}/>Guardian</span></>}</div>
   </section>
   <aside className="rightRail">
    <section className="unitCard panel">
     {field?<div className="builder">
      <h2><Triangle size={21}/> Formation</h2>
      <div className="switcher">{(['trap','ward'] as const).map(mode=><button key={mode} className={mode===field.mode?'active':''} onClick={()=>setDraft({...field,mode})}>{mode==='trap'?<Lock size={16}/>:<Shield size={16}/>}{mode==='trap'?'Trap':'Ward'}</button>)}</div>
      <p>{field.mode==='trap'?'Hit enemies now. Keep survivors inside until your next turn.':'Protect allies inside until the ward breaks or you dissolve it.'}</p>
      <div className="row"><b>{field.anchors.length} / 12 corners</b><button onClick={()=>setDraft({...field,anchors:[]})}>Clear</button></div>
      <div className="corners">{field.anchors.map(id=><button key={id} onClick={()=>pick(game.units[id])}>{sq(game.units[id])}</button>)}</div>
      <div className={'validate '+(problem?'':'good')} role="status">{!problem&&<strong>{field.mode==='trap'?power(game,field)+' base damage':wardPct(field)+'% protection'}<br/></strong>}{desc}{cost>game.ap&&<p>No AP left for another {field.mode}.</p>}</div>
      <button className="suggest" onClick={()=>{const f=suggest(game,field.mode,selected);if(f){setDraft(f);tell('')}else hint('No triangle or four-corner shape found. Try more corners or move an ally.')}}><Sparkles size={16}/>Suggest shape</button>
      <div className="buildBtns"><button onClick={reset} aria-label="Cancel formation"><X size={20}/></button>
       <button disabled={!!problem||!playable||cost>game.ap} onClick={()=>send({type:'field',...field})}>Cast {field.mode} · {cost?'1 AP':'Free'}</button></div>
     </div>:<>
      <Stats u={unit} game={shown}/>
      {deploying?<button className="formation guideBtn" onClick={()=>{setRule(3);open('rules')}}><BookOpen size={18}/>Creature guide</button>:motion!=='move'?<button className="formation" onClick={reset}><X size={16}/>Cancel {motion}</button>:
       <div className="formationRow">
        <button className="formation" onClick={beginField} disabled={!playable||(!game.ap&&!game.free.trap&&!game.free.ward)}><span className="triIcon"><Triangle size={20}/><i/><i/><i/></span>Form trap or ward</button>
        {game.fields.length>0&&<button className={'fieldList '+(jump||shifts.length?'available':'')} onClick={()=>open('fields')}><Layers size={15}/>{jump||shifts.length?'Travel & formations':'Active formations'} ({game.fields.length})</button>}
       </div>}
     </>}
    </section>
    <section className="actions panel">
    {deploying?<><div className="ap preparing"><span>{wait?'Formation locked':mode==='cpu'?'vs Vesper':online?'Online duel':'Local duel'}</span>{online?<button onClick={()=>open('waiting')}>{room?.code}<Copy size={14}/></button>:<b><Users size={15}/> 12 vs 12</b>}</div>
     <button disabled={busy||wait&&!!room?.ready} className="end" onClick={()=>wait?open('waiting'):ready()}><span/>{wait?!room?.ready?'Invite rival':'Waiting…':mode==='cpu'?'Start battle':'Lock layout'}<span/></button></>:
    <>
     <div className={'ap team'+game.side}><span>Action points</span><div aria-label={game.ap+' of '+startAP(game)+' actions'}>{Array.from({length:startAP(game)},(_,a)=><i key={a} className={game.ap>a?'lit':''}/>)}</div><b>{game.ap}/{startAP(game)}</b></div>
     <div className="bonuses">{(['trap','ward'] as const).map(m=><button key={m} className={game.free[m]?'fresh':''} disabled={!playable||!game.free[m]&&!game.ap} onClick={()=>{reset();setDraft({mode:m,anchors:unit.side===game.side?[unit.id]:[]})}}>{m==='trap'?<Lock size={14}/>:<Shield size={14}/>}{m==='trap'?'Trap':'Ward'} · {game.free[m]?'Free':'1 AP'}</button>)}</div>
     <button className="end" disabled={(!myTurn&&!won)||busy||!!field} onClick={()=>won?open('new'):send({type:'end'})}><span/>{won?'New match':ai?'Thinking…':!myTurn?'Waiting…':'End turn'}<span/></button>
    </>}
    </section>
   </aside>
  </main>
  <div className="mobileNav"><button onClick={()=>deploying?(setRule(0),open('rules')):open('log')}><ScrollText size={16}/>{deploying?'Deployment rules':'Battle log'}</button><button onClick={()=>open('new')}><Swords size={16}/>New match</button></div>
  {popup&&<Dialog title={headerTitles[popup]} close={leave}>
   {popup==='handoff'&&<div className="copy"><p>Blue’s layout is locked and hidden. Hand the device to Red to set up the other team.</p><button className="blueBtn" onClick={leave}>Deploy Red</button></div>}
   {popup==='fields'&&<div className="copy">
    {jump&&<button className="blueBtn" onClick={()=>movement('travel')}><ArrowLeftRight size={17}/>Travel with {name(unit)} · 1 AP</button>}
    {!jump&&!shifts.length&&<p>Select an ally inside a formation to see available free steps and ward travel.</p>}
    {game.fields.map((f,i)=><div className={'fieldDetail team'+f.side} key={i}>
     <h3>{f.mode==='ward'?<Shield/>:<Lock/>}{label(f.side)} · {f.mode==='ward'?'Ward '+wardPct(f)+'%':'Trap'}</h3>
     <p>{vertices(game,f).map(sq).join(' · ')}</p>
     <small>{f.mode==='ward'?'Protected':'Trapped'} · {targets(game,f).map(sq).join(', ')||'None'}</small>
     {shifts.includes(i)&&<button className="blueBtn" onClick={()=>movement('shift',i)}><Footprints size={16}/>Reposition {sq(unit)} · Free</button>}
     {f.mode==='ward'&&f.side===game.side&&playable&&<button className="dismiss" onClick={()=>{leave();void send({type:'dissolve',index:i})}}>Dissolve ward</button>}
    </div>)}
   </div>}
   {popup==='rules'&&<Rules tab={rule} setTab={setRule}/>}
   {popup==='log'&&<GameLog game={game} full/>}
   {popup==='menu'&&<div className="menu">
    <button onClick={()=>open('new')}><Swords/>New match<ChevronRight/></button>
    <button onClick={()=>setSound(!sound)}>{sound?<Volume2/>:<VolumeX/>}Sound effects <b>{sound?'On':'Off'}</b></button>
    {typeof document!=='undefined'&&document.fullscreenEnabled&&<button onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();leave()}catch{setError('Fullscreen is unavailable in this browser.')}}}>{expanded?<Minimize/>:<Expand/>}{expanded?'Exit fullscreen':'Fullscreen'}</button>}
    {room&&<button onClick={()=>open('waiting')}><Globe2/>Room code<b>{room.code}</b></button>}
    {!won&&<button disabled={!playable} onClick={()=>open('resign')}><Flag/>Resign match</button>}
   </div>}
   {popup==='new'&&<div className="menu">
    <p>Starting a new match replaces this duel on your device.</p>
    <button onClick={()=>start('cpu')}><Monitor/>Play against Vesper<ChevronRight/></button>
    <button onClick={()=>start('local')}><Users/>Two players · one device<ChevronRight/></button>
    <button onClick={()=>{setCode('');open('online')}}><Globe2/>Online room<ChevronRight/></button>
    <button onClick={leave}><Undo2/>Return to board</button>
   </div>}
   {popup==='online'&&<div className="copy">
    <p>Play from two browsers. Both players need access to this site. Rooms expire after 24 hours of inactivity.</p>
    <button className="blueBtn" disabled={busy} onClick={()=>connect('create','')}><Plus size={18}/>Create a room</button>
    <form onSubmit={e=>{e.preventDefault();void connect('join')}}><label htmlFor="room">Join by room code</label><div className="row"><input id="room" autoComplete="off" maxLength={10} placeholder="10-character code" value={code} onChange={e=>setCode(e.target.value.trim().toUpperCase())}/><button disabled={busy||code.length!==10}>Join</button></div></form>
    {busy&&<p>Connecting…</p>}
   </div>}
   {popup==='waiting'&&room&&<div className="copy">
    <p>{room.ready?'Both players are connected to the room.':'Share this code with a player who has access to this site. They can choose New match → Online room to join.'}</p>
    <div className="code">{room.code}</div>
    <button className="blueBtn" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+'/?room='+room.code);setCopied(true)}catch{setError('Copy the room code above instead.')}}}>{copied?<Check size={18}/>:<Copy size={18}/>}{copied?'Link copied':'Copy invite link'}</button>
    <p>Keep this tab open. Your seat is saved in this tab for reloads.</p>
   </div>}
   {popup==='resign'&&<div className="copy"><p>Your opponent wins immediately.</p><button className="blueBtn" onClick={()=>{leave();void send({type:'resign'})}}>Resign</button><button className="dismiss" onClick={leave}>Keep playing</button></div>}
   {popup==='won'&&<div className="copy"><Crown className="trophy"/><p>{game.winner==='draw'?'Only the two Guardians remain. Neither side wins.':(game.log[0].type==='end'?'The duel ended by resignation.':(game.winner===0?'The red Guardian has fallen.':'The blue Guardian has fallen.'))} The match ended on turn {game.turn}.</p><button className="blueBtn" onClick={()=>open('new')}>New match</button><button className="dismiss" onClick={leave}>Review board</button></div>}
   {error&&<p className="error" role="alert">{error}</p>}
  </Dialog>}
 </div>
}
