let context:AudioContext|undefined
export function chime(action:string,enabled:boolean){
 if(!enabled)return
 try{
   context??=new AudioContext()
   if(context.state==='suspended')void context.resume()
   const ctx=context
   const tones:Record<string,number[]>={move:[340,530],select:[510],field:[330,440,660,880],hit:[180,90],end:[440,587,740],win:[440,554,660,880]}
   ;(tones[action]||tones.select).forEach((f,i)=>{
    const t=ctx.currentTime+i*.065,o=ctx.createOscillator(),v=ctx.createGain()
    o.type=action==='hit'?'triangle':'sine';o.frequency.value=f
    o.frequency.exponentialRampToValueAtTime(action==='hit'?f/3:f*1.02,t+.16)
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.055,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+.22)
    o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+.24)
   })
 }catch{}
}
