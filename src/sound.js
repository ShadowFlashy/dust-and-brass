// Preload local CC0 recordings. No sound is started before a user gesture.
const clips={}
for(const key of ['pistol','report','hammer','release','lever','insert','can','plate','bell','wind','crank','glass','glass2']){
  clips[key]=fetch('assets/'+key+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null)
}
let audio,master
export let audible=true
export function unlock(){
  if(!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    master=audio.createGain()
    master.gain.value=.64
    const limiter=audio.createDynamicsCompressor()
    master.connect(limiter).connect(audio.destination)
    for(const key in clips)clips[key]=clips[key].then(data=>data?audio.decodeAudioData(data):null).catch(()=>null)
    play('wind',.09,1,0,0,true)
  }
  if(audio.state==='suspended')audio.resume().catch(()=>{})
}
export function toggle(){
  audible=!audible
  if(master)master.gain.setTargetAtTime(audible?.64:0,audio.currentTime,.015)
  return audible
}
async function play(key,volume,rate=1,pan=0,delay=0,loop=false){
  if(!audio || !audible)return
  const buffer=await clips[key]
  if(!buffer)return
  const source=audio.createBufferSource(), gain=audio.createGain()
  source.buffer=buffer
  source.loop=loop
  source.playbackRate.value=rate
  gain.gain.value=volume
  source.connect(gain)
  const stereo=audio.createStereoPanner()
  stereo.pan.value=Math.min(1,Math.max(-1,pan))
  gain.connect(stereo).connect(master)
  source.start(audio.currentTime+delay)
}
export const click=()=>play('hammer',.54,.9+Math.random()*.09)
export const dry=()=>play('release',.32,1.22)
export const bell=()=>play('bell',.43,.93)
export const insert=()=>play('insert',.65,1.13)
export const lever=()=>play('lever',.66,.86)
export const crank=()=>play('crank',.26,1.15,.42)
export function shot(points,mode=0,can=false,x=0,bottle=false){
  play(mode<=1 || mode===5?'pistol':'report',mode===2?.46:.67,(mode===3?.79:.96)+Math.random()*.085,mode===2?.22:0)
  if(!points)return
  if(bottle){
    // Let the crack cut through the report, followed by loose pieces landing.
    const pan=x/2.6
    play('glass',.91,.92+Math.random()*.17,pan,.063)
    play('glass2',.47,.84+Math.random()*.22,pan*.59,.145)
  }else play(can?'can':'plate',.66,points===15?1.25:.98,x/5,.085)
}
