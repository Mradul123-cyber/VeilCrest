import type {Side,Game,Command,Point} from './engine'
export type Room={side:Side,code:string,version:number,ready:boolean,game:Game}
export async function roomRequest(action:string,code='',version=0,command?:Command,places?:Point[]):Promise<Room>{
 const key='veilcrest-seat-'+(code||'new')
 let token=sessionStorage.getItem(key)
 if(!token||action==='create')token=crypto.randomUUID()
 const response=await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,code,token,version,command,places}),signal:AbortSignal.timeout(12000)})
 const data=await response.json().catch(()=>null) as (Room & {error?:string})|null
 if(!response.ok||!data?.game)throw Error(data?.error||'Room service is unavailable. Try again shortly.')
 sessionStorage.setItem('veilcrest-seat-'+data.code,token)
 return data
}
