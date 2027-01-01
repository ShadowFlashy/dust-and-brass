// Short synthesized sound effects. No samples or network requests.
let audio
export let audible=true
export function unlock() {
  if(!window.AudioContext) return
  audio ??= new AudioContext()
  if(audio.state==='suspended') audio.resume().catch(()=>{})
}
export function toggle(){audible=!audible;return audible}
function tone(hz,seconds,volume,type='sine',delay=0){
  if(!audio || !audible) return
  const osc=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+delay
  osc.type=type
  osc.frequency.value=hz
  gain.gain.setValueAtTime(volume,start)
  gain.gain.exponentialRampToValueAtTime(.0001,start+seconds)
  osc.connect(gain).connect(audio.destination)
  osc.start(start)
  osc.stop(start+seconds)
}
export function click(){tone(640,.036,.055,'triangle');tone(1350,.048,.045,'triangle',.046)}
export function dry(){tone(155,.08,.04,'square')}
export function shot(points) {
  if(!audio || !audible) return
  const n=Math.floor(.15*audio.sampleRate)
  const buffer=audio.createBuffer(1,n,audio.sampleRate)
  const a=buffer.getChannelData(0)
  for(let i=0;i<n;i++) a[i]=(Math.random()-.5)*Math.exp(-6*i/n)*.75
  const src=audio.createBufferSource()
  src.buffer=buffer
  src.connect(audio.destination)
  src.start()
  tone(89,.21,.23,'triangle')
  if(points){
    tone(points===15?1240:950,.4,.06,'sine',.085)
    tone(2063,.16,.03,'sine',.085)
  }
}
