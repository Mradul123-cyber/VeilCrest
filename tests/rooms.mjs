import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
// Supply the route with a fresh SQLite database implementing the D1 methods Drizzle uses.
const sqlite=new DatabaseSync(':memory:')
sqlite.exec(fs.readFileSync('drizzle/0000_unique_mathemanic.sql','utf8'))
globalThis.testBinding={
  prepare(sql){
   const stmt=sqlite.prepare(sql)
   return {bind(...args){return {run(){return stmt.run(...args)},raw(){stmt.setReturnArrays(true);return stmt.all(...args)},all(){return {results:stmt.all(...args)}}}}}
  }
}
registerHooks({resolve(s,c,next){
 if(s==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export const env={DB:globalThis.testBinding}'}
 if(s==='../../../db')s+='/index.ts'
 if(s==='../../../db/schema'||s==='../../engine'||s==='./schema'&&c.parentURL.endsWith('/db/index.ts'))s+='.ts'
 return next(s,c)
}})
const {POST}=await import('../app/api/rooms/route.ts')
const one=crypto.randomUUID(),two=crypto.randomUUID(),other=crypto.randomUUID()
let code
async function send(action,token,version,command,expected=200){
 const r=await POST(new Request('https://example.test/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,code,version,command,places:command?.places})}))
 const out=await r.json()
 assert.equal(r.status,expected,out.error)
 assert(!JSON.stringify(out).includes(token))
 return out
}
const room=await send('create',one)
code=room.code
assert(!room.ready)
const rival=await send('join',two)
assert.equal(rival.side,1)
assert(rival.ready)
await send('join',other,0,null,403)
const {initial,layout}=await import('../app/engine.ts')
const fresh=initial(),blue=layout(fresh,0),red=layout(fresh,1)
const move={type:'move',id:0,x:5,y:6}
assert(room.game.units.slice(12).every(u=>u.x<0))
await send('move',one,1,move,409)
await send('deploy',one,1,{places:red},400)
blue[10]={x:0,y:10}
const a=await send('deploy',one,1,{places:blue})
assert.equal(a.game.ready[0],true)
assert.deepEqual((await send('poll',two)).game.units.slice(0,12).map(u=>u.x),Array(12).fill(-100))
red[10]={x:11,y:1}
const b=await send('deploy',two,1,{places:red})
assert.equal(b.game.units[10].x,0)
assert.equal((await send('poll',one)).game.units[22].x,11)
assert.equal((await send('deploy',one,3,{places:layout(fresh,0)})).game.units[10].x,0)
await send('move',two,3,move,403)
const next=await send('move',one,3,move)
assert.equal(next.game.ap,1)
await send('move',one,3,move,409)
assert.deepEqual((await send('poll',two)).game,next.game)
await send('move',one,4,{type:'end'})
const shield=await send('move',two,5,{type:'field',anchors:[12,19,20],mode:'ward'})
assert.equal(shield.game.fields.length,1)
assert.equal(shield.game.ap,3)
assert.deepEqual((await send('poll',one)).game,shield.game)
console.log('Rooms passed: seats, hidden rosters, simultaneous locks, stale turns, no replay, free ward.')
