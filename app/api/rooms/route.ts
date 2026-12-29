import {eq,and,isNull,lt} from 'drizzle-orm'
import {getDb} from '../../../db'
import {matches} from '../../../db/schema'
import {act,initial,arrange,visible,setup, type Game} from '../../engine'
export const dynamic='force-dynamic'
const fail=(error:string,status=400)=>Response.json({error},{status})
const day=86400000
function describe(row:typeof matches.$inferSelect,token:string){
 const side=token===row.blue?0:1
 const g=JSON.parse(row.state) as Game
 if(g.rules!==2)return fail('This room uses the earlier rules. Start a new room.',410)
 return Response.json({code:row.code,side,ready:!!row.red,game:visible(g,side),version:row.version},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(request:Request){
 if(!request.headers.get('content-type')?.includes('application/json'))return fail('Send JSON.')
 const data=await request.json().catch(()=>null) as any
 if(!data||typeof data.token!=='string'||!/^[a-f0-9-]{36}$/i.test(data.token))return fail('Invalid player key.')
 const {action,token,code,version,command}=data
 const db=getDb()
 if(action==='create'){
  await db.delete(matches).where(lt(matches.expires,Date.now()))
  const row={code:crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase(),blue:token,red:null,state:JSON.stringify(initial()),version:0,expires:Date.now()+day}
  await db.insert(matches).values(row)
  return describe(row,token)
 }
 if(typeof code!=='string'||!/^[A-F0-9]{10}$/.test(code))return fail('Use a 10-character room code.')
 const row=await db.select().from(matches).where(eq(matches.code,code)).get()
 if(!row||row.expires<Date.now())return fail('Room not found or expired.',404)
 if(token!==row.blue&&token!==row.red){
   if(action!=='join'||row.red)return fail('That seat is unavailable.',403)
   const [seated]=await db.update(matches).set({red:token,version:row.version+1}).where(and(eq(matches.code,code),isNull(matches.red))).returning()
   return seated?describe(seated,token):fail('Room is full.',409)
 }
 if(action==='poll'||action==='join')return describe(row,token)
 if(action==='deploy'){
   const s=token===row.blue?0:1
   let current=row
   for(let attempt=0;attempt<3;attempt++){
     const state=JSON.parse(current.state) as Game
     if(state.rules!==2)return fail('Please start a new room.',410)
     if(state.ready[s])return describe(current,token)
     const next=arrange(state,s,data.places,true)
     if(!next)return fail('Choose 12 different positions in your five rows.')
     const [updated]=await db.update(matches).set({state:JSON.stringify(next),version:current.version+1,expires:Date.now()+day}).where(and(eq(matches.code,code),eq(matches.version,current.version))).returning()
     if(updated)return describe(updated,token)
     const latest=await db.select().from(matches).where(eq(matches.code,code)).get()
     if(!latest)return fail('Room expired.',404)
     current=latest
   }
   return fail('Try locking your layout again.',409)
 }
 if(action!=='move')return fail('Unsupported command.')
 if(!row.red||version!==row.version)return fail('The board has changed. Refreshing…',409)
 const game:Game=JSON.parse(row.state)
 if(game.rules!==2||setup(game))return fail('Wait for both deployments.',409)
 if(token!==(game.side?row.red:row.blue))return fail('Wait for your turn.',403)
 const next=act(game,command)
 if(!next)return fail('Invalid action.')
 const [updated]=await db.update(matches).set({state:JSON.stringify(next),version:row.version+1,expires:Date.now()+day}).where(and(eq(matches.code,code),eq(matches.version,version))).returning()
 return updated?describe(updated,token):fail('This turn has already changed.',409)
}
