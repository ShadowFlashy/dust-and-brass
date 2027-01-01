import {gatling} from './gatling.js'
import {rifle} from './rifle.js'
import {spentCases} from './rifle-action.js'
import {revolver} from './revolver.js'
import {makeHands} from './hands.js'
import {makeEffects} from './effects.js'
import {workbench,magazineControls} from './workbench.js'
import {outlaw} from './outlaw.js'
import {FanSweep,DoublePull,revolverPlay} from './revolver-input.js'
import {LeverCycle,HandOff} from './controls.js'
import {Challenge,games} from './challenges.js'
import {makeSigns} from './signs.js'
import {inspection} from './inspect.js'
import * as T from 'three'
import {Round, names, order, radiusOnPlate} from './rules.js'
import {readPad, ThumbPad, crankAngle, dialAngle, ThumbMotion} from './controls.js'
import {group,ball,card} from './art.js'
import {makeRange} from './range.js'
import {resupply,accent} from './resupply.js'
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
const effects=makeEffects(world),cases=spentCases(world)
const {plates,wheel}=makeRange(world)
const pistol=revolver(world),mount=gatling(world)
const {cylinder}=pistol, {rig,crank}=mount
const gated=revolver(world,true),repeater=rifle(world)
const hands=makeHands(world,mount,repeater)
const bench=workbench(world,{0:pistol,4:gated,3:repeater},mount)
const rival=outlaw(world),sticks=magazineControls(mount)
const lever=new LeverCycle(),handoff=new HandOff(),best=[]
const leftGrip=new T.Object3D(),rightGrip=new T.Object3D(),bracedAim=new T.Quaternion()
let braced=false,braceTime=0
let gun=pistol.gun,haptics=true,lowered=false
const steady=new T.Vector3(),handRear=new T.Object3D()
const guideGrip=accent(world,.032).root
guideGrip.castShadow=guideGrip.visible=false
const signs=makeSigns(world),handTip=new T.Object3D()
const studio=inspection(renderer,scene)
const tableCam=new T.PerspectiveCamera(54,1,.025,200)
let atBench=false,stowed=false
function toggleTable(){
  if(stage!==0 || studio.active || vr)return
  cancelActions()
  atBench=!atBench
  hands.hide()
  $('hud').hidden=atBench
  $('rackbar').hidden=!atBench
  view.style.cursor='default'
  gun.visible=!atBench && round.mode!==2
  bench.show(atBench,-1)
  if(atBench)ammo.bench()
  else ammo.reset()
  renderer.shadowMap.needsUpdate=true
}
$('table').onclick=$('standUp').onclick=toggleTable
function tablePick(e){
  cursor.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),tableCam)
  return bench.pointed(cursor)
}
function drawBench(){
  tableCam.aspect=camera.aspect
  const factor=Math.max(1,1.81/camera.aspect)
  tableCam.position.set(-.16,.94+.92*factor,-.52+.58*factor)
  tableCam.lookAt(-.16,.94,-.52)
  tableCam.updateProjectionMatrix()
  mount.position(.38,-.42)
  mount.pointAt(new T.Vector3(2.36,1.27,-6.5))
  renderer.render(scene,tableCam)
}
let stage=free?0:1,challenge=new Challenge(stage)
let leverShown=0,leverStart=-1000,returning=false,loadStart=-1
let lockedAt=-1000,hover=-1,touching=false,swing=0,previousFrame=0,dryTime=-1000
const sandbox=makeSandbox(world,plates),ammo=resupply(world,cylinder)
const dot=ball(world,new T.MeshBasicMaterial({color:0x9fffff}),0,0,0,.03,undefined,undefined,1)
const grip=ball(world,new T.MeshBasicMaterial({color:0xffe6a1}),0,0,0,.016,undefined,undefined,1)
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
const board=card(world,0,4.76,-7.85,7.1,1.29)
const aim=new T.Raycaster(), point=new T.Vector2()
const modes=[...$('modes').children]
const records=[]
let vr=false, align=true, round=new Round(), toastUntil=0, fired=-1000
let lastTrigger=false, lastLeft=false, lastSwitch=false, lastBoard='', drag=false
let feedback='', activeSource, endLabel=''
const padLeft=new ThumbPad(),padRight=new ThumbPad()
let thumbTravel=0
let leftHanded=false, motion=new ThumbMotion()
const now=()=>performance.now()

const double=new DoublePull(),fan=new FanSweep()
const freePalm=new T.Object3D(),relativePalm=new T.Vector3(),inverseGun=new T.Quaternion()
let mouseHeld=false,fanAt=-1,fanHeld=false,fanTravel=0,fanHand=-1
const cue=group(world)
const guideMat=new T.MeshBasicMaterial({color:0x68f9ec,transparent:true,opacity:.8,depthWrite:false})
cue.add(new T.Mesh(new T.TorusGeometry(.026,.002,6,36),guideMat))
for(const sign of [-1,1]){
  const tick=new T.Mesh(new T.BoxGeometry(.019,.003,.003),guideMat)
  tick.rotation.z=sign*.64
  tick.position.set(.0075*sign,-.04,0)
  cue.add(tick)
}
cue.visible=false

function canFan(){
  return revolverPlay(stage) && (round.mode===0 || round.mode===4) &&
    !round.done && !round.open && !stowed && !challenge.finished
}
function releaseMouse(){
  mouseHeld=false
  fanAt=-1
  if(!vr)double.reset()
}
function cancelActions(){
  padLeft.interrupt()
  padRight.interrupt()
  ammo.drop()
  thumbTravel=0
  releaseMouse()
  double.reset(vr)
  fan.reset()
  handoff.reset()
  braced=false
  fanHeld=cue.visible=false
  fanHand=-1
  fanTravel=0
}
function actionShot(){
  if(round.open || round.done || challenge.finished)return
  round.cocked=true
  fire()
}
function squeezeTrigger(force,t){
  const before=double.travel
  if(double.sample(force,t)){
    actionShot()
  }else if(before<.5 && double.travel>=.5){
    pulse(.12,23)
  }
}
function fanGesture(frame,controller){
  const valid=setPose(frame,controller?.gripSpace??controller?.targetRaySpace,freePalm)
  if(valid)relativePalm.copy(freePalm.position).sub(gun.position).applyQuaternion(inverseGun.copy(gun.quaternion).invert())
  const armed=fan.armed
  const fireNow=fan.sample(valid?relativePalm:null,freePalm.position.y,leftHanded)
  if(fireNow){
    pulse(.38,43,controller)
    actionShot()
  }else if(!armed && fan.armed){
    pulse(.15,26,controller)
    sound.click()
  }
  fanTravel=fan.travel
  // The physical hand stays clear of the aiming controller. The glove
  // follows the assisted stroke along the virtual hammer.
  if(fan.near)fanHand=fan.armed?fanTravel:T.MathUtils.clamp((.15-relativePalm.y)/.10,0,1)
  cue.visible=!round.open
  cue.position.set(leftHanded?.145:-.145,fan.armed?.049:.17,.025).applyQuaternion(gun.quaternion).add(gun.position)
  cue.quaternion.copy(gun.quaternion)
  guideMat.color.setHex(fan.armed?0xffbe63:0x68f9ec)
  return fan.armed?'Sweep down to the amber ring':'Raise your free hand to the blue ring'
}
function desktopActions(t){
  if(panel.open || challenge.finished || round.open || round.done)return
  if(round.mode===5 && !round.cocked)squeezeTrigger(mouseHeld?1:0,t)
  if(!canFan() || !mouseHeld)return
  fanHeld=true
  if(fanAt<0){fanHand=0;return}
  const elapsed=t-fanAt
  fanHand=T.MathUtils.smoothstep(elapsed,0,92)-T.MathUtils.smoothstep(elapsed,105,205)
  fanTravel=fanHand
  if(elapsed>=92){
    fanTravel=0
    if(!fan.armed){
      fan.armed=true
      sound.click()
      actionShot()
    }
    if(elapsed>205)fanAt=-1
  }
}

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
function pulse(strength,duration,source=activeSource){
  if(!haptics || !source)return
  const pad=source.gamepad
  const motor=pad?.hapticActuators?.[0]
  try{
    if(motor?.pulse)motor.pulse(strength,duration)?.catch(()=>{})
    else pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration,strongMagnitude:strength,weakMagnitude:strength*.65})?.catch(()=>{})
  }catch{} // Haptics are optional on WebXR devices.
}
function changeStick(){
  if(!round.changeStick())return
  sound.insert()
  pulse(.39,80)
  message(round.magazine?'Loaded  •  12 shots':'Magazine out  •  Insert a fresh stick')
  updateLabels()
}
function leverAction(event){
  if(event==='out'){sound.lever();pulse(.27,50)}
  if(event==='ready'){
    round.cocked=true
    sound.insert()
    pulse(.41,57)
    updateLabels()
  }
  if(event==='slip')message('Grip the fore-end again')
}
function updateLabels(){
  const m=round.mode
  const belt=m===2 && free
  const capacity=belt?12:6
  const remaining=belt?round.ammo:6-round.shots.length
  $('metric').textContent=stage===2?'LEFT':stage===3?'BOUT':free?'HITS':'1–6'
  $('reload').hidden=belt?round.ammo===12:!round.manual || round.shots.length===0
  $('reload').textContent=belt?(round.magazine?'Lift stick  E':'Insert stick  E'):round.open?(round.single?'Insert one  E':'Insert rounds  E'):'Reload  E'
  $('score').textContent=String(stage>=2?challenge.points:round.score).padStart(3,'0')
  $('rounds').innerHTML=Array.from({length:capacity},(_,i)=>'<i class="'+(i<remaining?'':'used')+'"></i>').join('')
  $('rounds').classList.toggle('belt',belt)
  $('rounds').setAttribute('aria-label',remaining+' shots remaining')
  $('status').textContent=round.done?'Round complete':m===2?'Turn the crank':
    m===1?'Aim for the gold ring':m===5 && !round.cocked?'Squeeze through the pull':round.cocked?'Ready to fire':m===3?'Cycle the lever':'Pull the hammer'
  $('keys').innerHTML=round.done?'<kbd>R</kbd> Play again':m===2?
    '<kbd>Click</kbd> Set aim <kbd>Drag</kbd> Turn dial':m===1?
    '<kbd>Mouse</kbd> Aim <kbd>Click</kbd> Fire':m===3?
    '<kbd>Space</kbd> Push &amp; return <kbd>Click</kbd> Fire':
    m===5?'<kbd>Hold click</kbd> Fire once':revolverPlay(stage)?
    '<kbd>Space</kbd> Cock  <kbd>Click</kbd> Fire  <kbd>Hold + F</kbd> Fan':
    '<kbd>Space</kbd> Cock <kbd>Click</kbd> Fire'
  if(matchMedia('(pointer:coarse)').matches && !round.done)
    $('keys').textContent=['First tap cocks • Tap target to fire','Tap a target to fire','Tap to aim • Drag around dial','Tap to cycle • Tap to fire','First tap cocks • Tap to fire','Hold to fire • Release to reset'][m]
  if(free && m===1) $('status').textContent='Hit a bottle, can or plate'
  if(stage>=2)$('status').textContent=challenge.status(now())
  if(round.open || round.needsStick){
    $('status').textContent=round.needsStick?(round.releasing?'Magazine unlocked':round.magazine?'Empty magazine':'Feed open'):round.single?'Loading gate open':'Cylinder open'
    $('keys').innerHTML='<kbd>E</kbd> '+(round.needsStick?(round.magazine?'Remove stick':'Insert spare'):round.single?'Insert one round':'Insert six rounds')
  }
  for(const [i,p] of plates.entries())p.marker.visible=stage===1 && round.target===i
}
function reset(mode=round.mode){
  cancelActions()
  modes[5].hidden=!revolverPlay(stage)
  if(mode===5 && !revolverPlay(stage))mode=0
  stowed=false
  $('table').hidden=stage!==0
  if(stage===3)mode=1
  round=new Round(mode,free)
  challenge=new Challenge(stage,now())
  effects.clear()
  cases.clear()
  returning=false
  loadStart=-1
  swing=leverShown=0
  leverStart=-1000
  lever.reset()
  sticks.reset()
  mount.turn(0)
  pistol.pose(0,0,0,0)
  gated.pose(0,0,0,0)
  repeater.pose(0,0,0)
  ammo.reset()
  sandbox.reset(stage===0 || stage===2,stage===0)
  for(const p of plates){p.face.visible=stage<2;p.base.visible=stage<2}
  renderer.shadowMap.needsUpdate=true
  motion=new ThumbMotion()
  drag=false
  lockedAt=fired=dryTime=-1000
  feedback=endLabel=$('toast').textContent=''
  pistol.gun.visible=gated.gun.visible=repeater.gun.visible=false
  gun=mode===4?gated.gun:mode===3?repeater.gun:pistol.gun
  gun.visible=mode!==2
  $('dial').hidden=mode!==2
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i))
  panel.close()
  updateLabels()
}
function reload(){
  if(round.mode===2 && !vr){changeStick();return}
  if(round.open){
    if(loadStart>=0)return
    loadStart=now()
    ammo.begin(loadStart)
    sound.click()
    pulse(.16,30)
    $('status').textContent=round.single?'Inserting round':'Seating loader'
    $('keys').textContent='Loading…'
    $('reload').hidden=true
    return
  }else{
    if(round.mode===3 && (leverShown>.01 || lever.forward || leverStart>=0))return
    if(!round.beginReload())return
    cancelActions()
    lever.reset()
    sound.lever()
  }
  pulse(.35,70)
  updateLabels()
}
function choose(game){
  if(game<0)return
  sound.unlock()
  sound.click()
  pulse(.18,55)
  stage=game
  free=stage!==1
  reset(stage>=2?1:stage===1?0:round.mode)
  message(games[game]+'  •  '+['Hit any target','Six shots','Hit the cans','Lower your hand'][game])
}
function endChallenge(){
  const value=challenge.points
  best[stage]=Math.max(best[stage]||0,value)
  const medal=stage===3?(challenge.hits===5?'Sheriff':challenge.hits>=3?'Deputy':'Rookie'):
    value>=180?'Sheriff':value>=80?'Deputy':'Rookie'
  effects.result(medal,value,best[stage],stage===3?challenge.hits+'/5 won':challenge.best+' hit streak')
  endLabel=medal+'  •  '+challenge.status(now())+'  •  Best '+best[stage]
  $('status').textContent=endLabel
  $('keys').textContent='Shoot a sign to play again'
  sound.bell()
  pulse(.34,94)
}
$('reload').onclick=reload
function cock(amount){
  if(round.mode===3){
    if(round.open || round.done || round.cocked)return
    if(amount && leverStart<0){
      leverStart=now()
      lever.forward=true
      sound.lever()
    }
    if(!amount)lever.forward=false
    return
  }
  const canMeasure=vr && !free && round.mode===0 && !round.cocked && !round.latched && !round.done
  const locked=round.thumb(amount,now())
  if(canMeasure) motion.sample(amount,aim.ray.direction,locked)
  if(locked){
    lockedAt=now()
    sound.click()
    pulse(.22,45)
    updateLabels()
  }
}
function fire(){
  if(round.done || round.open || round.empty || round.needsStick || challenge.finished)return
  if(stage===3 && (challenge.phase==='lower' || challenge.phase==='result'))return
  if(round.mode===3 && (lever.travel>.01 || leverStart>=0))return
  const target=free?sandbox.find(aim.ray,stage===2):null
  const radius=stage===3?(challenge.phase==='draw'?radiusOnPlate(aim.ray.origin,aim.ray.direction,rival.target):Infinity):
    free?target.radius:radiusOnPlate(aim.ray.origin,aim.ray.direction,plates[round.target])
  const result=round.pull(radius,now())
  if(result==='dry'){
    dryTime=now()
    sound.dry()
    pulse(.09,26)
    message(round.mode===3?'Cycle the lever':'Cock the hammer first')
    return
  }
  fired=now()
  if(result){
    const face=stage===3?rival.target:free?target.item:plates[order[round.shots.length-1]]
    if(face.bottle)sandbox.smash(face,aim.ray,fired)
    else effects.impact(aim.ray,face.z,fired,face,stage===0)
  }
  if(round.mode===2)effects.eject(rig,new T.Vector3(.08,-.06,.08),1,fired)
  if(stage!==3 && target?.item?.can && result)target.item.hit=fired
  const notice=challenge.shot(!!result,fired)
  if(round.empty){round.beginReload();lever.reset();cancelActions()}
  sound.shot(result,round.mode,stage!==3 && target?.item?.can,target?.item?.x,stage===0 && target?.item?.bottle)
  pulse(round.mode===2?.37:.64,round.mode===2?38:68)
  if(result===15 && vr){
    const src=activeSource
    setTimeout(()=>pulse(.16,30,src),95)
  }
  if(round.mode===2)sound.crank()
  message(notice || (round.open?'Empty • Reload':result===15?'Bullseye  +15':target?.item?.bottle && result?'Glass  +10':result? 'Hit  +10':'Miss'))
  updateLabels()
  if(challenge.finished)endChallenge()
  if(round.done){
    const row={input:vr?'VR':'Desktop',mode:names[round.mode],hits:round.hits,score:round.score,
      early:round.errors,ms:Math.round(round.elapsed(now())),shots:round.shots.map(s=>s.points).join(' '),
      hand:vr?(round.mode===2?'Both':leftHanded?'Left':'Right'):'Pointer',
      span:round.shotSpan(fired),
      samples:motion.degrees.length,
      meanAngle:motion.degrees.length?(motion.degrees.reduce((a,b)=>a+b,0)/motion.degrees.length).toFixed(2):''}
    records.push(row)
    endLabel=names[round.mode]+'   •   '+round.hits+'/6 hits   •   '+round.score+' pts   •   Shots 1–6   '+(row.span/1000).toFixed(1)+'s'
    if(!vr) results()
  }
}

// Desktop rehearsal uses the same ray test and game state as the headset.
function placeStand(){
  // Always planted on the right, within reach of the tracked crank hand.
  const shift=Math.min(1,camera.aspect/.98)
  if(vr)mount.position(.38,-.42)
  else if(round.mode===2)mount.position(.505*Math.min(1,camera.aspect/1.53),camera.position.z-1.26)
  else mount.position(1.22*shift,camera.position.z-1.52)
  mount.pointAt(round.mode===2?aim.ray.at(6,new T.Vector3()):new T.Vector3(vr?2.36:-.81,1.27,-6.5))
}
function desktopRay(){
  aim.setFromCamera(point,camera)
  const shift=Math.min(1,camera.aspect/.98)
  gun.position.copy(camera.position).add(new T.Vector3(.126*shift,-.131,-.33))
  gun.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),aim.ray.at(6,new T.Vector3()).sub(gun.position).normalize())
  gun.rotateZ(.104)
  if(round.mode===3){
    gun.position.set(camera.position.x+.124*shift,camera.position.y-.111,camera.position.z-.387)
    gun.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),aim.ray.at(6,new T.Vector3()).sub(gun.position).normalize())
    gun.rotateZ(.107)
    // Turn the prop in for a clear desktop view of the right-hand gate.
    if(swing>0){
      gun.position.lerp(new T.Vector3(.078*shift,camera.position.y-.046,camera.position.z-.405*Math.max(1,1.48/camera.aspect)),swing)
      gun.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.25,-1.08,-.03,'YXZ')),swing)
    }
  }
  if(round.mode!==3 && round.mode!==2 && swing>0){
    // Present the actual openings, clear of the HUD and the player's wrist.
    const gate=round.mode===4
    const scale=Math.max(1,1.52/camera.aspect)
    gun.position.lerp(new T.Vector3((gate?.075:.083)*shift,camera.position.y-(gate?.037:.065),camera.position.z-(gate?.309:.29)*scale),swing)
    gun.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(gate?.02:.28,gate?-.91:-.32,gate?-.14:.11,'YXZ')),swing)
  }
  lowered=point.y<-.35
  placeStand()
}
function moveAim(e) {
  point.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
  $('aim').style.left=e.clientX+'px'
  $('aim').style.top=e.clientY+'px'
  desktopRay()
}
const cursor=new T.Raycaster()
function pointSign(e){
  cursor.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera)
  return signs.hit(cursor.ray)
}
view.onpointermove=e=>{
  if(vr || drag || panel.open || studio.active)return
  if(atBench){view.style.cursor=tablePick(e)>=0?'pointer':'default';return}
  hover=pointSign(e)
  view.style.cursor=hover>=0?'pointer':'crosshair'
  if(round.mode!==2 && !round.open)moveAim(e)
}
view.oncontextmenu=e=>e.preventDefault()
view.onpointerdown=e=>{
  if(vr || panel.open || drag || studio.active)return
  sound.unlock()
  if(atBench){
    const pick=tablePick(e)
    if(pick>=0){toggleTable();reset(pick);sound.insert()}
    return
  }
  const sign=pointSign(e)
  if(sign>=0 && e.button===0 && !round.open && !round.needsStick){choose(sign);return}
  if(challenge.finished)return
  if(round.open || round.needsStick){reload();return}
  moveAim(e)
  if(round.done){results();return}
  if(round.mode===2) {message('Drag around the dial');return}
  if(e.button===2 || (e.pointerType!=='mouse' && !round.cocked && [0,3,4].includes(round.mode))){
    cock(1)
    cock(0)
  }else if(e.button===0){
    if(round.mode===5 && !round.cocked){
      mouseHeld=true
      squeezeTrigger(1,now())
    }else if(canFan()){
      mouseHeld=true
      if(round.cocked)fire()
      else message('Hold click and tap F to fan')
    }else fire()
  }
}
addEventListener('pointerup',e=>{if(e.button===0)releaseMouse()})
addEventListener('pointercancel',releaseMouse)
const dial=$('dial')
function dragCrank(e){
  if(!drag) return
  const b=dial.getBoundingClientRect()
  const x=e.clientX-b.left-b.width/2, y=e.clientY-b.top-b.height/2
  round.crank(Math.hypot(x,y)<b.width*.15?null:dialAngle(x,y),now(),fire)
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
  if(vr || e.repeat || panel.open)return
  if(atBench){if(e.code==='KeyB' || e.code==='Escape')toggleTable();return}
  if(e.code==='KeyB'){toggleTable();return}
  if(e.code==='KeyI' || (studio.active && e.code==='Escape')){cancelActions();studio.toggle(round.mode);return}
  if(studio.active)return
  if(e.code==='Space'){e.preventDefault();sound.unlock();cock(1)}
  if(e.code==='KeyR')reset()
  if(e.code==='KeyF' && canFan() && mouseHeld && fanAt<0){
    fan.armed=false
    fanAt=now()
  }
  if(e.code==='Digit6' && revolverPlay(stage))reset(5)
  if(e.code==='KeyE') reload()
  if(['Digit1','Digit2','Digit3','Digit4','Digit5'].includes(e.code)) reset(Number(e.code.slice(-1))-1)
  if(e.code==='KeyH') guide()
})
addEventListener('keyup',e=>{if(e.code==='Space' && !vr)cock(0)})
addEventListener('blur',()=>{if(!vr){releaseMouse();cock(0)}})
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
    guideGrip.visible=false
    cancelActions()
    lever.reset()
    motion.start=null
    gun.visible=grip.visible=dot.visible=false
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
  const sourceFor=side=>sources.find(s=>s.handedness===side && s.gamepad && !s.hand)??sources.find(s=>s.handedness===side)
  const left=sourceFor('left'),right=sourceFor('right')
  const forceIndex=query.has('index')
  const l=readPad(left?.gamepad,forceIndex?['valve-index']:left?.profiles,padLeft)
  const r=readPad(right?.gamepad,forceIndex?['valve-index']:right?.profiles,padRight)
  const support=leftHanded?r:l, dominant=leftHanded?l:r
  thumbTravel=dominant.pull
  const strip=leftHanded?padLeft:padRight
  const thumbControl=dominant.strip?'Slide down the thumb pad':'Pull the stick down'
  // Evaluate the grip edge of each controller independently. A left pickup
  // works even while the right controller is asleep or already squeezed.
  const gotL=setPose(frame,left?.gripSpace??left?.targetRaySpace,leftGrip)
  const gotR=setPose(frame,right?.gripSpace??right?.targetRaySpace,rightGrip)
  const held=stowed?-1:round.mode
  const pickL=bench.select(leftGrip.position,gotL && l.squeeze,held,'left')
  const pickR=bench.select(rightGrip.position,gotR && r.squeeze,held,'right')
  const useLeft=pickL!==-1 && (leftHanded || pickR===-1)
  const pick=useLeft?pickL:pickR
  if(stage===0 && !round.open && !round.needsStick && pick!==-1){
    const picker=useLeft?left:right
    if(pick===-2 && useLeft===leftHanded){
      stowed=true
      cancelActions()
      gun.visible=false
      sound.insert()
      pulse(.2,48,picker)
      return
    }
    if(pick>=0){
      if(pick!==2)leftHanded=useLeft
      if(stowed && pick===round.mode){stowed=false;cancelActions()}
      else reset(pick)
      lastTrigger=lastLeft=true
      lever.reset()
      sound.insert()
      pulse(.22,52,picker)
      if(pick!==2)message((useLeft?'Left':'Right')+' hand  •  '+names[pick])
      return
    }
  }
  const gap=gotL && gotR?leftGrip.position.distanceTo(rightGrip.position):Infinity
  const canPass=stage===0 && !stowed && !round.open && round.mode!==2 &&
    !dominant.trigger && !support.trigger && !lever.forward && !lever.travel
  if(handoff.sample(gap,dominant.squeeze,support.squeeze,canPass)){
    leftHanded=!leftHanded
    cancelActions()
    lever.reset()
    lastTrigger=lastLeft=true
    message(leftHanded?'Left hand':'Right hand')
    pulse(.28,55,leftHanded?left:right)
    return
  }
  const change=Math.abs(support.switchAxis)>.78
  if(stage!==3 && change && !lastSwitch){
    const count=revolverPlay(stage)?6:5
    reset((round.mode+(support.switchAxis>0?1:count-1))%count)
  }
  if((round.done || challenge.finished) && support.trigger && !lastLeft && hover<0)reset()
  const reloadPressed=support.trigger && !lastLeft
  lastLeft=support.trigger
  lastSwitch=change
  const mounted=round.mode===2
  const source=mounted || leftHanded?left:right
  const select=mounted?l.trigger:dominant.trigger
  activeSource=mounted?right:source
  const valid=setPose(frame,source?.targetRaySpace,gun)
  gun.visible=valid && !mounted
  grip.visible=mounted && setPose(frame,right?.gripSpace??right?.targetRaySpace,grip)
  dot.visible=false
  guideGrip.visible=false
  if(!valid) {
    cancelActions()
    lever.reset()
    motion.start=null
    round.crank(null,t,fire)
    lastTrigger=true
    paintBoard('Point the '+(mounted || leftHanded?'left':'right')+' controller at the range',t)
    return
  }
  lowered=gun.position.y<1.17
  const goodHand=leftHanded?gotL:gotR
  handRear.position.copy((leftHanded?leftGrip:rightGrip).position)
  const holdBoth=revolverPlay(stage) && !mounted && round.mode!==3 && !round.open &&
    !stowed && support.squeeze && gap>=.075 && gap<=.19
  if(holdBoth){
    if(!braced){bracedAim.copy(gun.quaternion);pulse(.15,28,leftHanded?right:left)}
    bracedAim.slerp(gun.quaternion,1-Math.exp(-.032*(t-braceTime)))
    gun.quaternion.copy(bracedAim)
    braceTime=t
  }
  braced=holdBoth
  aim.ray.origin.copy(gun.position)
  aim.ray.direction.set(0,0,-1).applyQuaternion(gun.quaternion)
  placeStand()
  hover=round.open || round.needsStick?-1:signs.hit(aim.ray)
  let pressed=-1
  for(const hand of [left,right]){
    if(setPose(frame,hand?.gripSpace??hand?.targetRaySpace,handTip)){
      const pad=signs.touch(handTip.position)
      if(pad>=0){pressed=pad;break}
    }
  }
  if(pressed>=0 && !touching){
    choose(pressed)
    touching=true
    lastTrigger=select
    return
  }
  touching=pressed>=0
  if(hover>=0 && select && !lastTrigger){
    choose(hover)
    lastTrigger=true
    return
  }
  if(reloadPressed && !stowed && free && !round.open && !challenge.finished && hover<0)reload()
  if(stowed){
    gun.visible=false
    grip.visible=goodHand
    grip.position.copy(handRear.position)
    grip.material.color.setHex(0xffe6a1)
    if(dominant.pull>.2 || (select && !lastTrigger)){
      stowed=false
      gun.visible=true
      sound.insert()
      if(select)lastTrigger=true
    }else{
      lastTrigger=select
      paintBoard(hover>=0?'Trigger to start '+games[hover]:'Look down • Grip a weapon with either hand',t)
      return
    }
  }
  let hint
  if(mounted){
    // Undo the aiming rotation before reading the crank in local coordinates.
    const local=grip.position.clone().sub(rig.position).applyQuaternion(rig.quaternion.clone().invert()).sub(crank.position)
    const reloadHint=sticks.track(round,grip,r.squeeze && grip.visible,changeStick)
    const a=crankAngle(local,!reloadHint && r.squeeze && grip.visible,round.angle,round.previous!==null)
    if(a!==null && round.previous===null){pulse(.16,34);sound.click()}
    round.crank(a,t,fire)
    hint=reloadHint || (a===null?'Aim left • Grip the crank on the right':'Keep gripping • Turn in a circle')
    grip.material.color.setHex(a===null?0xffe6a1:0x59efcb)
  } else if(round.mode===3 && !round.open){
    const hand=leftHanded?right:left
    grip.visible=setPose(frame,hand?.gripSpace??hand?.targetRaySpace,grip)
    guideGrip.position.copy(aim.ray.origin).addScaledVector(aim.ray.direction,.28)
    guideGrip.quaternion.copy(gun.quaternion)
    guideGrip.visible=!lever.origin
    const front=grip.position
    const close=front.distanceTo(guideGrip.position)<.16
    const event=lever.sample(handRear.position,front,goodHand && grip.visible && support.squeeze && (close || lever.origin))
    if(round.cocked){lever.travel=0;lever.forward=false}
    if(event==='grip'){
      steady.copy(aim.ray.direction)
      pulse(.2,45,hand)
    }
    if(!round.cocked)leverAction(event)
    if(lever.origin){
      // Keep the fore-end planted during the forward and return stroke.
      if(lever.travel<.12)steady.copy(aim.ray.direction)
      gun.position.copy(front).addScaledVector(steady,-.28)
      gun.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),steady)
      aim.ray.direction.copy(steady)
      aim.ray.origin.copy(gun.position)
    }
    if(dominant.trigger && !lastTrigger && lever.origin)fire()
    hint=!lever.origin?'Grip the front marker with your other hand':lever.forward?'Bring the trigger hand back':round.cocked?'Ready • Press trigger':'Push the trigger hand forward'
  } else if(round.open){
    if(dominant.touched)strip.interrupt()
    dot.visible=false
    const hand=leftHanded?right:left
    grip.visible=setPose(frame,hand?.gripSpace??hand?.targetRaySpace,grip)
    hint=ammo.hand(grip,support.squeeze,reload,t,leftHanded?'right':'left',round.mode===4?gated.port:repeater.port,taken=>{
      pulse(taken?.21:.07,taken?39:19,hand)
      if(taken)sound.click()
    })
  } else {
    const side=leftHanded?'left':'right'
    const ready=round.cocked
    if(!dominant.trigger || !canFan() || braced)fan.reset()
    if(round.mode===5){
      const trigger=source?.gamepad?.buttons[0]
      const force=trigger?.value ?? (dominant.trigger?1:0)
      if(!double.travel)cock(dominant.pull)
      if(round.cocked){
        if(!double.blocked && dominant.trigger && !lastTrigger){
          double.reset(true)
          fire()
        }else if(force<.12)double.reset()
      }else if(hover<0)squeezeTrigger(force,t)
      else double.reset(force>=.12)
      hint=round.cocked?'Hammer locked • Press trigger':double.blocked?'Release the trigger':double.travel?'Keep squeezing to fire':dominant.strip?'Squeeze slowly or slide down the pad':'Squeeze slowly or pull the stick'
    }else if(canFan() && dominant.trigger && hover<0 && !braced){
      if(dominant.touched)strip.interrupt()
      fanHeld=true
      if(!lastTrigger && ready)fire()
      if(!round.open)hint=fanGesture(frame,leftHanded?right:left)
    }else{
      cock(dominant.pull)
      if(dominant.trigger && !lastTrigger) fire()
      hint=round.mode===1?'Aim with '+side+' hand • Press trigger':round.cocked?'Locked • Press '+side+' trigger':round.latched?(dominant.strip?'Lift your thumb to rearm':'Release stick to rearm'):dominant.strip && dominant.touched?(dominant.pull>.1?'Slide farther down to lock':'Start at top • Slide down'):canFan()?thumbControl+' • Hold trigger to fan':thumbControl+' • Lift • Fire'
    }
    if(braced)hint=round.cocked || round.mode===1?'Braced • Fire':round.mode===5?'Braced • Squeeze through the pull':'Braced • '+thumbControl
    if(dominant.missing && [0,4].includes(round.mode))hint='Pad unavailable • Check SteamVR inputs or use Quick shot'
  }
  const plate=stage===3?rival.target:free?(sandbox.find(aim.ray,stage===2).item??plates[2]):plates[round.target]
  if(!round.open && (hover>=0 || plate) && aim.ray.direction.z<-.1){
    const depth=hover>=0?signs.z+.025:plate.z+(plate.can ? .21 : plate.bottle ? .12 : .07)
    const d=(depth-aim.ray.origin.z)/aim.ray.direction.z
    if(d>0){
      aim.ray.at(d,dot.position)
      if(hover<0 && plate.hitTest && plate.hitTest(aim.ray)<=1){
        plate.hitTest(aim.ray,dot.position)
        dot.position.z+=.035
      }
      dot.visible=true
    }
  }
  lastTrigger=select
  paintBoard(hover>=0?'Trigger to start '+games[hover]:hint,t)
}
function paintBoard(hint,t) {
  const line=challenge.finished?endLabel:stage>=2?games[stage]+'   /   '+challenge.points+' pts   /   '+challenge.status(t,true):round.done?endLabel:names[round.mode]+'    /    '+round.score+' pts    /    '+(free && round.mode===2?round.ammo+' left':free && !round.manual?round.hits+' hits':(6-round.shots.length)+' left')
  const note=round.done||challenge.finished?(leftHanded?'Right':'Left')+' trigger to replay':feedback || hint
  if(lastBoard===line+note+hands.mode) return
  lastBoard=line+note+hands.mode
  board.paint((c,w,h)=>{
    c.fillStyle='#302018';c.fillRect(0,0,w,h)
    c.strokeStyle='#e7ae54';c.lineWidth=5;c.strokeRect(7,7,w-14,h-14)
    c.textAlign='center'
    c.fillStyle='#ffeaca';c.font='700 54px Barlow, sans-serif';c.fillText(line,w/2,65,w-42)
    c.fillStyle='#ffcb6e';c.font='700 45px Barlow, sans-serif';c.fillText(note,w/2,124,w-42)
    c.fillStyle='#f9ddad';c.font='700 28px Barlow, sans-serif';c.fillText((leftHanded?'RIGHT':'LEFT')+' STICK  ◀   CHANGE MODE   ▶     •     '+hands.mode.toUpperCase()+' FINGERS',w/2,164,w-42)
  })
}
$('vr').onclick=async()=>{
  sound.unlock()
  let session
  try {
    if(!navigator.xr) throw Error('This browser does not expose WebXR.')
    session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking']})
    session.addEventListener('end',()=>{
      vr=false
      hands.stop()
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
    hands.start()
    align=vr=true
    lastTrigger=lastLeft=lastSwitch=true
    board.visible=true
    reset()
    stowed=stage===0 && round.mode===0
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
    <p><b>Choose an event.</b> Aim at a sign and press the trigger or click it. In VR you can also touch the small console on your left. Selecting the same sign restarts the event.</p>
    <p><b>Sandbox</b> has bottles, cans and hinged plates. <b>Study</b> gives six shots at the gold ring. <b>Tin Rush</b> gives 30 seconds to hit cans and build a streak. <b>Duel</b> uses Quick shot. Start each bout with your hand low or mouse in the bottom third. Wait for the bell, then hit the outlaw’s chest before he draws. Raising early loses a bout.</p>
    <label><input id="southpaw" type="checkbox" ${leftHanded?'checked':''}> Aim left-handed except on the tripod</label><br>
    <label><input id="pulse" type="checkbox" ${haptics?'checked':''}> Controller vibration when available</label>
    <p><b>Gloves.</b> The VR board identifies the source. Joints come from WebXR hand tracking. Index means the local SteamVR helper is supplying finger curls. Estimated uses grip, trigger and thumb controls. To test each digit on desktop use Inspect → Glove.</p>
    <p><b>Pick up a prop in Sandbox</b> with either hand. Squeeze near its grip on the front bench. That hand aims and fires. Squeeze the other grip beside a pistol to steady it. To pass a handheld gun in Sandbox hold both grips side by side, then release the original one. In Sandbox squeeze at its spot again to put it back. On desktop press B to look down at the bench. The tripod sits on your right. Use the other stick to switch at any time outside a duel. Desktop keys 1–5 switch weapons. Key 6 selects Double action in Sandbox or Tin Rush. I inspects and R restarts.</p>
    <p><b>Reload any weapon.</b> Use the support trigger (left by default) after a shot. An empty weapon opens automatically. Look down at the open walnut case on your free hand’s side. Grip the raised item in the centre and move it to the gold marks on the gun. Top break and Quick shot take one loader. The gate revolver and rifle take one cartridge per grip. For the Gatling lift the stick first. Desktop uses E to start and E to insert. Study ends at six shots.</p>
    <p><b>Revolvers</b> on Index use the narrow thumb pad. Touch the top or centre, slide down to the click, lift and press the trigger. Other controllers without a pad use the stick. Quick shot only needs the trigger. Desktop uses Space and click.</p>
    <p><b>Fanning.</b> In Sandbox and Tin Rush hold the trigger on Revolver or Gate revolver. Raise the free hand beside the hammer to the blue ring, then sweep down to amber. Keep the controllers apart. Raise and repeat. On desktop hold the left mouse button and tap F for each shot.</p>
    <p><b>Double action (6).</b> One longer squeeze turns the cylinder and releases the hammer. Release fully to reset. Hold the mouse for one shot. Cocking with the thumb first still gives you an immediate shot. Study and Duel keep their original controls.</p>
    <p><b>Lever rifle.</b> Grip the marked fore-end with the support hand. Hold that hand steady. Push the trigger hand forward about 10 cm and bring it back. Press the trigger. A spent case comes out on the next stroke. Roll the right side into view to reload one round at a time. On desktop press and release Space, wait for the lever to close, then click. Inspect → Action view or Gate view shows the cycle in slow motion.</p>
    <p><b>Gatling.</b> Aim left and grip the wooden crank on the right. Circle the axle. Outside Study, lift the spent magazine with the right grip. Release, grip the spare on the right and place it in the top socket. Desktop uses E twice. Click to set aim and drag around the crank dial.</p>
    <p>Face forwards when entering VR. Use the other hand (left by default) to switch modes with a sideways stick flick or replay with its trigger after six shots. Switching resets the round. Gatling always uses both hands as described above.</p>
    <nav><button id="resume" class="gold">Back to range</button><button id="showLog">Session log</button></nav>`)
  $('pulse').onchange=e=>{haptics=e.target.checked}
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
    ${records.length?'<table><thead><tr><th>Input</th><th>Mode</th><th>Hits</th><th>Early</th><th>Shots 1–6</th></tr></thead><tbody>'+
    records.map(r=>`<tr><td>${r.input}</td><td>${r.mode}</td><td>${r.hits}/6</td><td>${r.early}</td><td>${(r.span/1000).toFixed(1)}s</td></tr>`).join('')+'</tbody></table>':'<p>Complete a six-shot round to see results here.</p>'}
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
$('inspect').onclick=()=>studio.toggle(round.mode)
$('help').onclick=guide
$('log').onclick=log
$('close').onclick=()=>panel.close()
board.visible=false
reset()
renderer.setAnimationLoop((_,frame)=>{
  const t=now()
  const dt=Math.min(.09,(t-previousFrame)/1000)
  previousFrame=t
  if(studio.active){studio.draw(t);return}
  if(atBench){drawBench();return}
  if(stage>=2){
    const wasDone=challenge.finished
    const cue=challenge.tick(t,lowered)
    if(cue==='bell'){sound.bell();pulse(.28,55)}
    else if(cue){sound.dry();message(cue)}
    if(challenge.finished && !wasDone)endChallenge()
    if(!challenge.finished && !round.open && !round.needsStick)$('status').textContent=challenge.status(t)
  }
  if(t>toastUntil && feedback) feedback=$('toast').textContent=''
  cue.visible=fanHeld=false
  fanTravel=0
  fanHand=-1
  if(vr && frame)headset(frame,t)
  else if(!vr){desktopRay();desktopActions(t)}
  signs.update(stage,hover,vr)
  rival.animate(challenge,t)
  bench.show(vr,stowed?-1:round.mode)
  sticks.show(round,vr,t)
  wheel.rotation.z=t*.00024
  if(free)sandbox.animate(t)
  else if(!round.done) plates[round.target].arrow.position.y=.81+.047*Math.sin(t*.004)
  const kick=Math.max(0,1-(t-fired)/175)
  gun.rotateX(kick*.12)
  flash.visible=t-fired<62 && !round.open
  if(flash.visible){
    const prop=round.mode===2?rig:gun
    flash.material.opacity=1-(t-fired)/62
    flash.position.set(0,round.mode===2?.054:round.mode===3?.006:.013,round.mode===2?-.68:round.mode===3?-.73:(round.mode===4?gated:pistol).barrelEnd).applyQuaternion(prop.quaternion).add(prop.position)
  }
  const oldSwing=swing
  swing=T.MathUtils.clamp(swing+(round.open?1:-1)*dt*5.5,0,1)
  if((round.mode===0 || round.mode===1 || round.mode===5) && round.open && swing>=.8 && oldSwing<.8)effects.eject(gun,new T.Vector3(0,.034,-.054),round.shots.length,t)
  effects.animate(t)
  cases.update(t)
  const stroke=Math.max(0,1-(t-Math.max(fired,dryTime))/130)
  const duration=round.mode===3?(vr?520:745):round.single?(vr?325:525):(vr?385:595)
  let progress=loadStart<0?-1:(t-loadStart)/duration
  const enter=vr?.25:.57
  let load=progress<enter?-1:(progress-enter)/(1-enter)
  if(progress>=1){
    round.load()
    loadStart=progress=load=-1
    sound.insert()
    pulse(.32,50)
    updateLabels()
    message(round.open?(6-round.shots.length)+' loaded':'Six rounds loaded')
  }
  if(round.mode===3){
    // A desktop press has to finish both halves of the visible stroke.
    // In VR the hand controls each frame directly.
    if(vr){
      leverShown=lever.travel
      returning=lever.forward
    }else if(leverStart>=0){
      if(!returning){
        leverShown=Math.min(1,leverShown+dt*6.4)
        returning=leverShown===1
      }else if(!lever.forward){
        leverShown=Math.max(0,leverShown-dt*6.4)
        if(leverShown===0){
          returning=false
          leverStart=-1
          leverAction('ready')
        }
      }
    }
    if(round.extract(leverShown)){
      cases.release(gun,t)
      sound.dry()
      pulse(.18,30)
    }
    repeater.pose(leverShown,round.cocked?1:0,stroke,{hasCase:round.spent,returning,load,offer:round.open})
  }else if(round.mode!==2){
    // The mouse has no analogue travel. Ease the thumb onto the hammer,
    // then let go while the hammer remains locked. VR uses live thumb travel.
    const manual=round.mode===0 || round.mode===4 || round.mode===5
    const thumb=vr?round.hammer:round.hammer*T.MathUtils.smoothstep(t-lockedAt,25,142)
    const travel=Math.max(thumb,fanTravel,double.travel)
    const release=manual?Math.max(0,1-(t-fired)/48):0
    const prop=round.mode===4?gated:pistol
    const press=fanHeld?1:Math.max(stroke,double.travel)
    prop.pose(Math.max(travel,release),round.shots.length+travel,swing,press)
  }
  if(free)ammo.update(t,dt,round,vr,leftHanded && vr,camera,round.mode===4?gated.port:repeater.port,grip,progress)
  mount.turn(round.angle)
  if(vr){
    hands.update(frame,t,dt,gun,round,leftHanded,setPose,stroke,lever,stowed,renderer.xr.getReferenceSpace(),fanHand,braced,thumbTravel,ammo.grasp)
    grip.visible=false
  }else hands.desktop(gun,round,fanHeld?1:Math.max(stroke,double.travel),dt,t-lockedAt,fanHand,ammo.grasp)
  if(!vr) {
    if(round.mode===2) $('arm').style.transform='rotate('+(-round.angle)+'rad)'
    const clock=stage===2?Math.max(0,Math.ceil((challenge.deadline-t)/1000))+'s':stage===3?Math.min(5,challenge.attempts+1)+'/5':free?String(round.hits):(round.shotSpan(t)/1000).toFixed(1)+'s'
    if($('time').textContent!==clock) $('time').textContent=clock
  }
  renderer.render(scene,camera)
  if(profile && !vr){
    const stats=renderer.info.render
    $('toast').textContent=stats.calls+' draw calls • '+stats.triangles+' triangles'
  }
})
