import * as T from 'three'
import {Round, names, order, radiusOnPlate} from './rules.js'
import {readPad, crankAngle, ThumbMotion} from './controls.js'
import {group,ball,card,revolver,gatling} from './art.js'
import {makeRange} from './range.js'
import {makeSandbox} from './sandbox.js'
import * as sound from './sound.js'

const $=id=>document.getElementById(id)
const view=$('view'), panel=$('panel')
const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false})
const query=new URLSearchParams(location.search)
const profile=query.has('profile')
let free=!query.has('study') && !profile
renderer.xr.enabled=true
renderer.xr.setReferenceSpaceType('local')
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const scene=new T.Scene()
scene.fog=new T.FogExp2(0xd8c6ae,.015)
const camera=new T.PerspectiveCamera(54,1,.025,200)
const world=group(scene)
const {plates,wheel}=makeRange(world)
const {gun,hammer,cylinder}=revolver(world)
const {rig,rotor,crank}=gatling(world)
const sandbox=makeSandbox(world,plates,gun,cylinder)
const dot=ball(world,new T.MeshBasicMaterial({color:0x9fffff}),0,0,0,.03,undefined,undefined,1)
const grip=ball(world,new T.MeshBasicMaterial({color:0xffe6a1}),0,0,0,.03,undefined,undefined,1)
const flare=document.createElement('canvas')
flare.width=flare.height=128
const ctx=flare.getContext('2d')
const fade=ctx.createRadialGradient(64,64,0,64,64,64)
for(const [r,colour] of [[0,'#fff8cd'],[.18,'#ffb532be'],[.52,'#f6741a4a'],[1,'#ff6a0900']])fade.addColorStop(r,colour)
ctx.fillStyle=fade
ctx.fillRect(0,0,128,128)
const flash=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(flare),blending:T.AdditiveBlending,depthWrite:false}))
flash.scale.setScalar(.17)
world.add(flash)
for(const m of [dot,grip,flash]) m.castShadow=m.visible=false
const board=card(world,0,3.54,-6.45,5.9,1.08)
const aim=new T.Raycaster(), point=new T.Vector2()
const modes=[...$('modes').children]
const records=[]
let vr=false, align=true, round=new Round(), toastUntil=0, fired=-1000
let lastTrigger=false, lastLeft=false, lastSwitch=false, lastBoard='', drag=false
let feedback='', activeSource, endLabel=''
let leftHanded=false, motion=new ThumbMotion()
const now=()=>performance.now()

function resize(){
  if(vr) return
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.fov=54
  camera.position.set(0,1.6,Math.max(0,8.9/camera.aspect-6))
  camera.rotation.set(-.022,0,0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  renderer.shadowMap.needsUpdate=true
}
resize()
addEventListener('resize',resize)
function message(text){
  feedback=text
  $('toast').textContent=text
  toastUntil=now()+850
}
function pulse(strength,duration){
  const actuator=activeSource?.gamepad?.hapticActuators?.[0]
  actuator?.pulse?.(strength,duration)?.catch(()=>{})
}
function updateLabels(){
  $('metric').textContent=free?'HITS':'TIME'
  $('free').setAttribute('aria-pressed',free)
  $('study').setAttribute('aria-pressed',!free)
  $('reload').hidden=!round.manual || round.shots.length===0
  $('reload').textContent=round.open?'Insert rounds  E':'Reload  E'
  $('score').textContent=String(round.score).padStart(3,'0')
  $('rounds').innerHTML=order.map((_,i)=>'<i class="'+(i<round.shots.length?'used':'')+'"></i>').join('')
  $('rounds').setAttribute('aria-label',(6-round.shots.length)+' shots remaining')
  $('status').textContent=round.done?'Round complete':round.mode===2?'Turn the crank':
    round.mode===1?'Aim for the gold ring':round.cocked?'Hammer locked':'Pull the hammer'
  $('keys').innerHTML=round.done?'<kbd>R</kbd> Play again':round.mode===2?
    '<kbd>Click</kbd> Set aim <kbd>Drag</kbd> Turn dial':round.mode===1?
    '<kbd>Mouse</kbd> Aim <kbd>Click</kbd> Fire':
    '<kbd>Space</kbd> Cock <kbd>Click</kbd> Fire'
  if(matchMedia('(pointer:coarse)').matches && !round.done)
    $('keys').textContent=['First tap cocks • Tap target to fire','Tap a target to fire','Tap to aim • Drag around dial'][round.mode]
  if(free && round.mode===1) $('status').textContent='Hit any can or plate'
  if(round.open){
    $('status').textContent='Cylinder open'
    $('keys').innerHTML='<kbd>E</kbd> Insert six rounds'
  }
  for(const [i,p] of plates.entries()) p.marker.visible=!free && round.target===i
}
function reset(mode=round.mode){
  round=new Round(mode,free)
  sandbox.reset(free)
  renderer.shadowMap.needsUpdate=true
  motion=new ThumbMotion()
  drag=false
  fired=-1000
  feedback=endLabel=$('toast').textContent=''
  rig.visible=mode===2
  gun.visible=!rig.visible
  $('dial').hidden=!rig.visible
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i))
  panel.close()
  updateLabels()
}
function reload(){
  if(round.open) {
    round.load()
    message('Six rounds loaded')
  } else if(!round.openCylinder()) return
  sound.click()
  pulse(.25,65)
  updateLabels()
}
$('free').onclick=()=>{if(!free){free=true;reset()}}
$('study').onclick=()=>{if(free){free=false;reset()}}
$('reload').onclick=reload
function cock(amount){
  const canMeasure=vr && !free && round.mode===0 && !round.cocked && !round.latched && !round.done
  const locked=round.thumb(amount,now())
  if(canMeasure) motion.sample(amount,aim.ray.direction,locked)
  if(locked){
    sound.click()
    pulse(.18,45)
    updateLabels()
  }
}
function fire(){
  if(round.done || round.open || round.empty) return
  const target=free?sandbox.find(aim.ray):null
  const radius=free?target.radius:radiusOnPlate(aim.ray.origin,aim.ray.direction,plates[round.target])
  const result=round.pull(radius,now())
  if(result==='dry'){
    sound.dry()
    pulse(.08,29)
    message('Cock the hammer first')
    return
  }
  fired=now()
  if(target?.item)target.item.hit=fired
  if(round.empty)round.openCylinder()
  sound.shot(result)
  pulse(.46,65)
  message(round.open?'Empty • Reload':result===15?'Bullseye  +15':result? 'Hit  +10':'Miss')
  updateLabels()
  if(round.done){
    const row={input:vr?'VR':'Desktop',mode:names[round.mode],hits:round.hits,score:round.score,
      early:round.errors,ms:Math.round(round.elapsed(now())),shots:round.shots.map(s=>s.points).join(' '),
      hand:vr?(round.mode===2?'Both':leftHanded?'Left':'Right'):'Pointer',
      span:round.shots[5].ms-round.shots[0].ms,
      samples:motion.degrees.length,
      meanAngle:motion.degrees.length?(motion.degrees.reduce((a,b)=>a+b,0)/motion.degrees.length).toFixed(2):''}
    records.push(row)
    endLabel=names[round.mode]+'   •   '+round.hits+'/6 hits   •   '+round.score+' pts   •   '+(row.ms/1000).toFixed(1)+'s'
    if(!vr) results()
  }
}

// Desktop rehearsal uses the same ray test and game state as the headset.
function desktopRay(){
  aim.setFromCamera(point,camera)
  const shift=Math.min(1,camera.aspect/.98)
  const held=rig.visible?rig:gun
  held.position.copy(camera.position).add(rig.visible?new T.Vector3(.19*shift,-.284,-.69):new T.Vector3(.196*shift,-.144,-.346))
  held.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),aim.ray.at(6,new T.Vector3()).sub(held.position).normalize())
}
function moveAim(e) {
  point.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
  $('aim').style.left=e.clientX+'px'
  $('aim').style.top=e.clientY+'px'
  desktopRay()
}
view.onpointermove=e=>{if(!vr && !drag && !rig.visible && !round.open) moveAim(e)}
view.oncontextmenu=e=>e.preventDefault()
view.onpointerdown=e=>{
  if(vr || panel.open || drag) return
  sound.unlock()
  if(round.open){reload();return}
  moveAim(e)
  if(round.done){results();return}
  if(rig.visible) {message('Drag around the dial');return}
  if(e.button===2 || (e.pointerType!=='mouse' && !round.cocked && round.mode===0)){
    cock(1)
    cock(0)
  } else if(e.button===0) fire()
}
const dial=$('dial')
function dragCrank(e){
  if(!drag) return
  const b=dial.getBoundingClientRect()
  const x=e.clientX-b.left-b.width/2, y=e.clientY-b.top-b.height/2
  round.crank(Math.hypot(x,y)<b.width*.15?null:Math.atan2(x,-y),now(),fire)
}
dial.onpointerdown=e=>{
  sound.unlock()
  dial.setPointerCapture(e.pointerId)
  drag=true
  dragCrank(e)
}
dial.onpointermove=dragCrank
dial.onlostpointercapture=()=>{drag=false;round.crank(null,now(),fire)}
addEventListener('keydown',e=>{
  if(vr || e.repeat || panel.open) return
  if(e.code==='Space'){e.preventDefault();sound.unlock();cock(1)}
  if(e.code==='KeyR') reset()
  if(e.code==='KeyE') reload()
  if(['Digit1','Digit2','Digit3'].includes(e.code)) reset(Number(e.code.slice(-1))-1)
  if(e.code==='KeyH') guide()
})
addEventListener('keyup',e=>{if(e.code==='Space' && !vr)cock(0)})
addEventListener('blur',()=>{if(!vr)cock(0)})
modes.forEach((b,i)=>b.onclick=()=>{if(i!==round.mode)reset(i)})
$('reset').onclick=()=>reset()
$('sound').onclick=()=>{
  sound.unlock()
  const on=sound.toggle()
  $('waves').setAttribute('d',on?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m-6 0 6-6')
  $('sound').setAttribute('aria-pressed',on)
}

// Align the stationary range once to the first headset pose. The camera
// then follows the headset alone. All aim calculations use range coordinates.
function setPose(frame,space,object) {
  const pose=space && frame.getPose(space,renderer.xr.getReferenceSpace())
  if(!pose) return false
  const {position,orientation}=pose.transform
  object.position.copy(position)
  world.worldToLocal(object.position)
  object.quaternion.copy(world.quaternion).invert().multiply(new T.Quaternion().copy(orientation))
  return true
}
function headset(frame,t){
  const session=frame.session, ref=renderer.xr.getReferenceSpace()
  const head=frame.getViewerPose(ref)
  if(!head || session.visibilityState!=='visible'){
    motion.start=null
    gun.visible=rig.visible=grip.visible=dot.visible=false
    round.crank(null,t,fire)
    lastTrigger=lastLeft=true
    return
  }
  if(align) {
    const {position,orientation}=head.transform
    const yaw=new T.Euler().setFromQuaternion(new T.Quaternion().copy(orientation),'YXZ').y
    world.rotation.y=yaw
    scene.environmentRotation.y=yaw+.48
    world.position.copy(position)
    world.position.y-=1.6
    world.updateMatrixWorld(true)
    renderer.shadowMap.needsUpdate=true
    align=false
  }
  const sources=Array.from(session.inputSources)
  const left=sources.find(s=>s.handedness==='left'), right=sources.find(s=>s.handedness==='right')
  const l=readPad(left?.gamepad), r=readPad(right?.gamepad)
  const support=leftHanded?r:l, dominant=leftHanded?l:r
  const change=Math.abs(support.switchAxis)>.78
  if(change && !lastSwitch) reset((round.mode+(support.switchAxis>0?1:2))%3)
  if(round.done && support.trigger && !lastLeft) reset()
  if(round.manual && support.trigger && !lastLeft && !round.open) reload()
  lastLeft=support.trigger
  lastSwitch=change
  const mounted=round.mode===2
  const source=mounted || leftHanded?left:right
  activeSource=mounted?right:source
  const valid=setPose(frame,source?.targetRaySpace,gun)
  gun.visible=valid && !mounted
  rig.visible=valid && mounted
  grip.visible=mounted && setPose(frame,right?.gripSpace??right?.targetRaySpace,grip)
  dot.visible=false
  if(!valid) {
    motion.start=null
    round.crank(null,t,fire)
    lastTrigger=true
    paintBoard('Point the '+(mounted || leftHanded?'left':'right')+' controller at the range',t)
    return
  }
  aim.ray.origin.copy(gun.position)
  aim.ray.direction.set(0,0,-1).applyQuaternion(gun.quaternion)
  const plate=free?(sandbox.find(aim.ray).item??plates[2]):plates[round.target]
  if(plate && aim.ray.direction.z<-.1){
    const d=(plate.z+(plate.can ? .21 : .07)-gun.position.z)/aim.ray.direction.z
    if(d>0){
      aim.ray.at(d,dot.position)
      dot.visible=true
    }
  }
  let hint
  if(mounted){
    // Aim from the left ray. Keep the hub within reach of the right hand.
    rig.position.set(0,1.27,-.37)
    const target=aim.ray.at(6,new T.Vector3())
    rig.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),target.sub(rig.position).normalize())
    const local=grip.position.clone().sub(rig.position).applyQuaternion(rig.quaternion.clone().invert()).sub(crank.position)
    const a=crankAngle(local,r.squeeze && grip.visible,round.angle,round.previous!==null)
    round.crank(a,t,fire)
    hint=a===null?'Aim left • Grip the crank with your right hand':'Keep gripping • Turn in a circle'
    grip.material.color.setHex(a===null?0xffe6a1:0x59efcb)
  } else if(round.open){
    dot.visible=false
    const hand=leftHanded?right:left
    grip.visible=setPose(frame,hand?.gripSpace??hand?.targetRaySpace,grip)
    hint=sandbox.reloadHand(grip,support.squeeze,reload)
  } else {
    cock(dominant.pull)
    if(dominant.trigger && !lastTrigger) fire()
    const side=leftHanded?'left':'right'
    hint=round.mode===1?'Aim with '+side+' hand • Press trigger':round.cocked?'Locked • Press '+side+' trigger':'Pull '+side+' stick down • Then press trigger'
  }
  lastTrigger=dominant.trigger
  paintBoard(hint,t)
}
function paintBoard(hint,t) {
  const line=round.done?endLabel:names[round.mode]+'    /    '+round.score+' pts    /    '+(free && !round.manual?round.hits+' hits':(6-round.shots.length)+' left')
  const note=round.done?(leftHanded?'Right':'Left')+' trigger to replay':feedback || hint
  if(lastBoard===line+note) return
  lastBoard=line+note
  board.paint((c,w,h)=>{
    c.fillStyle='#302018';c.fillRect(0,0,w,h)
    c.strokeStyle='#e7ae54';c.lineWidth=5;c.strokeRect(7,7,w-14,h-14)
    c.textAlign='center'
    c.fillStyle='#ffeaca';c.font='700 54px Barlow, sans-serif';c.fillText(line,w/2,65,w-42)
    c.fillStyle='#ffcb6e';c.font='700 45px Barlow, sans-serif';c.fillText(note,w/2,124,w-42)
    c.fillStyle='#f9ddad';c.font='700 28px Barlow, sans-serif';c.fillText((leftHanded?'RIGHT':'LEFT')+' STICK  ◀   CHANGE MODE   ▶',w/2,164,w-42)
  })
}
$('vr').onclick=async()=>{
  sound.unlock()
  let session
  try {
    if(!navigator.xr) throw Error('This browser does not expose WebXR.')
    session=await navigator.xr.requestSession('immersive-vr')
    session.addEventListener('end',()=>{
      vr=false
      const finished=round.done
      activeSource=null
      world.position.set(0,0,0)
      world.rotation.y=0
      scene.environmentRotation.y=.48
      dot.visible=grip.visible=board.visible=false
      resize()
      reset()
      if(finished) log()
    })
    await renderer.xr.setSession(session)
    align=vr=true
    lastTrigger=lastLeft=lastSwitch=true
    board.visible=true
    reset()
  } catch(e) {
    if(session) await session.end().catch(()=>{})
    dialog('HEADSET SETUP','VR unavailable','<p>Start SteamVR with both controllers on. Check that SteamVR is your active OpenXR runtime, then open the HTTPS page or localhost in a WebXR browser and try again.</p><p id="reason"></p><nav><button id="practice" class="gold">Play on desktop</button></nav>')
    $('reason').textContent=e.message
    $('practice').onclick=()=>panel.close()
  }
}
function dialog(label,title,body) {
  $('eyebrow').textContent=label
  $('heading').textContent=title
  $('body').innerHTML=body
  if(!panel.open)panel.showModal()
}
function guide(){
  dialog('RANGE GUIDE','How to play',`
    <p><b>Sandbox</b> · Knock over cans and swing the plates. In Revolver the cylinder opens when empty, or open it early with the free-hand trigger. Grip the glowing loader below with that hand and bring it to the cylinder. On desktop use E to open and E to refill. Quick shot and Gatling refill automatically.</p>
    <p><b>Study</b> · Only the gold ring scores. It moves after each shot. Six shots end a round. A hit earns 10 points, a bullseye 15. A premature pull costs time, no ammo.</p>
    <label><input id="southpaw" type="checkbox" ${leftHanded?'checked':''}> Use left hand for Revolver and Quick shot in VR</label>
    <p><b>Revolver</b> · Pull the aiming stick down or press the first face button to cock. Release, aim and press the trigger. On desktop use Space or right-click, then left-click. On touch, tap twice.</p>
    <p><b>Quick shot</b> · Same range, trigger only.</p>
    <p><b>Gatling</b> · Aim with your left controller. Squeeze the right grip near the handle and circle around the axle. On desktop, click to lock aim and drag around the crank dial. Re-aim between turns.</p>
    <p>Face forwards when entering VR. Use the other hand (left by default) to switch modes with a sideways stick flick or replay with its trigger after six shots. Switching resets the round. Gatling always uses both hands as described above.</p>
    <nav><button id="resume" class="gold">Back to range</button><button id="showLog">Session log</button></nav>`)
  $('southpaw').onchange=e=>{leftHanded=e.target.checked}
  $('resume').onclick=()=>panel.close()
  $('showLog').onclick=log
}
function results(){
  dialog('ROUND COMPLETE',round.score+' / 90 points',`
    <p>${endLabel}</p><p>Early trigger pulls: ${round.errors}<br>Bullseyes: ${round.shots.filter(s=>s.points===15).length}</p>
    <nav><button id="again" class="gold">Play again</button><button id="showLog">Session log</button></nav>`)
  $('again').onclick=()=>reset()
  $('showLog').onclick=log
}
function log(){
  dialog('THIS TAB ONLY','Session log',`
    ${records.length?'<table><thead><tr><th>Input</th><th>Mode</th><th>Hits</th><th>Early</th><th>Time</th></tr></thead><tbody>'+
    records.map(r=>`<tr><td>${r.input}</td><td>${r.mode}</td><td>${r.hits}/6</td><td>${r.early}</td><td>${(r.ms/1000).toFixed(1)}s</td></tr>`).join('')+'</tbody></table>':'<p>Complete a six-shot round to see results here.</p>'}
    <p>Only completed Study rounds appear here. The CSV includes the interval from shot one to six for fair timing. Download before refreshing or closing this tab.</p>
    <nav>${records.length?'<button id="save" class="gold">Download CSV</button>':''}<button id="back">Back to range</button></nav>`)
  $('back').onclick=()=>round.done?reset():panel.close()
  if(records.length) $('save').onclick=()=>{
    const csv=['input,mode,hits,score,early_pulls,duration_ms,shot_points,hand,first_to_sixth_ms,pull_samples,mean_pull_degrees',...records.map(r=>Object.values(r).join(','))].join('\r\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
    a.download='dust-and-brass.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
}
$('help').onclick=guide
$('log').onclick=log
$('close').onclick=()=>panel.close()
board.visible=false
reset()
renderer.setAnimationLoop((_,frame)=>{
  const t=now()
  if(t>toastUntil && feedback) feedback=$('toast').textContent=''
  if(vr && frame) headset(frame,t)
  else if(!vr) desktopRay()
  wheel.rotation.z=t*.00024
  if(free)sandbox.animate(t,round.open,leftHanded && vr,vr)
  else if(!round.done) plates[round.target].arrow.position.y=.81+.047*Math.sin(t*.004)
  const kick=Math.max(0,1-(t-fired)/175)
  gun.rotateX(kick*.12)
  flash.visible=t-fired<62 && !round.open
  if(flash.visible){
    const prop=rig.visible?rig:gun
    flash.material.opacity=1-(t-fired)/62
    flash.position.set(0,0,rig.visible?-.68:-.32).applyQuaternion(prop.quaternion).add(prop.position)
  }
  hammer.rotation.x=round.hammer*.98
  cylinder.rotation.z=(round.shots.length+round.hammer)*Math.PI/3
  rotor.rotation.z=crank.rotation.x=round.angle
  if(!vr) {
    if(rig.visible) $('arm').style.transform='rotate('+round.angle+'rad)'
    const clock=free?String(round.hits):(round.elapsed(t)/1000).toFixed(1)+'s'
    if($('time').textContent!==clock) $('time').textContent=clock
  }
  renderer.render(scene,camera)
  if(profile && !vr){
    const stats=renderer.info.render
    $('toast').textContent=stats.calls+' draw calls • '+stats.triangles+' triangles'
  }
})
