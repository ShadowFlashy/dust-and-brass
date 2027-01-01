import {gatling} from './gatling.js'
import {rifle} from './rifle.js'
import {revolver} from './revolver.js'
import {glove} from './hands.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

// Inspection is a separate camera on copies of the game props. Its slow
// demonstration loop never calls the game rules or writes a Study result.
export function inspection(renderer,range){
  const $=id=>document.getElementById(id)
  const camera=new T.PerspectiveCamera(36,1,.005,35)
  const orbit=new OrbitControls(camera,renderer.domElement)
  orbit.enabled=false
  orbit.enableDamping=true
  orbit.minDistance=.12
  orbit.maxDistance=5
  let hand,testing=false,detail=false,gateView=false,double=false
  let scene,pistol,gated,sideGate=false,mount,longGun,isRifle=false,showBig=false,active=false,playing=true,cycle=0,last=0,full=false
  function build(){
    scene=new T.Scene()
    scene.background=new T.Color(0x282825)
    scene.environment=range.environment
    scene.environmentIntensity=1.1
    scene.add(new T.HemisphereLight(0xffeed9,0xc3bbc5,1.3))
    for(const [x,y,z,c] of [[-2,4,1,0xffddb4],[3,2,-3,0xe5f0ff],[-1,-1,-1,0xd1ad76]]){
      const light=new T.DirectionalLight(c,1.9)
      light.position.set(x,y,z)
      scene.add(light)
    }
    hand=glove(scene,'right')
    hand.root.rotation.set(1.48,.21,.03)
    pistol=revolver(scene)
    gated=revolver(scene,true)
    longGun=rifle(scene)
    mount=gatling(scene)
    mount.rack.visible=mount.spare.root.visible=false
    mount.position(0,0)
    mount.pointAt(new T.Vector3(0,1.2,-4))
    mount.feet.traverse(m=>m.castShadow=false)
  }
  function frame(){
    const aspect=innerWidth/innerHeight
    const scale=Math.max(1,1.5/aspect)
    if(testing){
      orbit.target.set(0,.046,0)
      camera.position.set(.13*scale,.085,.448*scale)
    }else if(showBig && detail){
      orbit.target.set(.065,1.174,.049)
      camera.position.set(.743*scale,1.476,.749*scale)
    }else if(showBig && full){
      orbit.target.set(0,.47,-.13)
      camera.position.set(2.95*scale,1.39,2.7*scale)
    }else if(showBig){
      orbit.target.set(0,1.285,-.197)
      camera.position.set(1.192*scale,1.56,.314*scale)
    }else if(isRifle && detail){
      orbit.target.set(0,gateView?-.028:-.009,-.071)
      if(gateView)camera.position.set(.204*scale,.029,.007*scale)
      else camera.position.set(.106*scale,.172*scale,.003*scale)
    }else if(isRifle && full){
      orbit.target.set(0,-.096,-.03)
      camera.position.set(.59*scale,.024,.094*scale)
    }else if(isRifle){
      orbit.target.set(0,-.112,-.17)
      camera.position.set(1.14*scale,.153,.045*scale)
    }else if(full){
      orbit.target.set(0,-.011,-.014)
      camera.position.set((sideGate?.112:-.112)*scale,.092*scale,.151*scale)
    }else{
      orbit.target.set(0,-.050,-.074)
      camera.position.set((sideGate?.409:-.409)*scale,.064,.091*scale)
    }
    orbit.update()
  }
  function setModel(mode,showHand=false){
    testing=showHand
    hand.root.visible=testing
    $('digits').hidden=!testing
    $('glove').textContent=testing?'Weapon':'Glove'
    $('phase').hidden=$('playMotion').hidden=$('switchProp').hidden=testing
    double=mode===5
    sideGate=mode===4
    isRifle=mode===3
    const big=mode===2
    showBig=big
    cycle=0
    full=false
    longGun.gun.visible=isRifle
    pistol.gun.visible=!big && !isRifle && !sideGate
    gated.gun.visible=sideGate
    mount.rig.visible=mount.fork.visible=mount.feet.visible=big
    $('model').textContent=double?'Double action':big?'Gatling':isRifle?'Lever rifle':sideGate?'Gate revolver':'Top break'
    $('switchProp').textContent=big?'View rifle':isRifle?'View side gate':sideGate?'View top break':'View Gatling'
    detail=false
    gateView=false
    $('detail').hidden=!(big || isRifle) || testing
    $('detail').textContent=isRifle?'Action view':'Crank view'
    $('wide').hidden=false
    if(testing){
      longGun.gun.visible=pistol.gun.visible=gated.gun.visible=false
      mount.rig.visible=mount.fork.visible=mount.feet.visible=false
      $('model').textContent='Finger movement'
      $('wide').hidden=true
    }
    $('wide').textContent=big?'Show tripod':isRifle?'Lever view':'Hammer view'
    frame()
  }
  function toggle(mode){
    active=!active
    $('hud').hidden=active
    $('bench').hidden=!active
    orbit.enabled=active
    renderer.domElement.style.cursor=active?'grab':'crosshair'
    if(active){
      if(!scene)build()
      setModel(mode)
      last=performance.now()
    }
  }
  const sliders=Array.from(document.querySelectorAll('#digits input'))
  $('glove').onclick=()=>setModel(double?5:showBig?2:isRifle?3:sideGate?4:0,!testing)
  $('switchProp').onclick=()=>setModel(showBig?3:isRifle?4:sideGate?0:2)
  $('detail').onclick=()=>{
    if(isRifle){
      gateView=detail && !gateView
      detail=true
      full=false
      cycle=gateView?.14:.475
      $('detail').textContent=gateView?'Action view':'Gate view'
      $('wide').textContent='Lever view'
      frame()
      return
    }
    detail=!detail
    full=false
    $('detail').textContent=detail?'Full view':'Crank view'
    $('wide').textContent='Show tripod'
    frame()
  }
  $('wide').onclick=()=>{
    detail=false
    $('detail').textContent=isRifle?'Action view':'Crank view'
    full=!full
    $('wide').textContent=showBig?(full?'Close up':'Show tripod'):(full?'Full view':isRifle?'Lever view':'Hammer view')
    frame()
  }
  $('playMotion').onclick=()=>{
    playing=!playing
    $('playMotion').textContent=playing?'Pause':'Play'
  }
  $('phase').oninput=e=>{
    cycle=Number(e.target.value)
    playing=false
    $('playMotion').textContent='Play'
  }
  $('leave').onclick=()=>toggle()
  function draw(now){
    if(playing)cycle=(cycle+(now-last)/(showBig?5000:isRifle?8400:6000))%1
    last=now
    $('phase').value=cycle
    if(testing){
      hand.pose(sliders.map(el=>Number(el.value)),.04)
      $('motion').textContent='Preview each finger'
    }else if(showBig){
      // One full turn advances ten positions. Swap clips at the top
      // of the lift, matching the removable stick used on the range.
      const turn=Math.min(1,cycle/.76)
      const lift=T.MathUtils.smoothstep(cycle,.76,.875)-T.MathUtils.smoothstep(cycle,.89,1)
      mount.turn(-turn*2*Math.PI)
      mount.magazine.count(cycle<.88?12-Math.floor(turn*10):12)
      mount.magazine.root.position.y=.103+.087*lift
      $('motion').textContent=cycle<.76?'Crank  /  rotating barrels and feed':cycle<.88?'Lift the stick':'Seat the fresh stick'
    }else if(isRifle){
      const ease=(a,b)=>T.MathUtils.smoothstep(cycle,a,b)
      const travel=ease(.30,.57)-ease(.65,.88)
      const load=cycle>=.025 && cycle<.265?(cycle-.025)/.24:-1
      const flight=cycle>=.495 && cycle<.91?(cycle-.495)*1.8:-1
      longGun.pose(travel,ease(.30,.52)-ease(.94,.96),ease(.9,.944)-ease(.95,.995),{
        hasCase:cycle<.495 || cycle>=.96,returning:cycle>=.57 && cycle<.88,load,flight
      })
      $('motion').textContent=cycle<.30?'Load one round through the side gate':
        cycle<.495?'Bolt draws the spent case back':cycle<.555?'Case ejects  /  carrier rises':
        cycle<.65?'Fresh round aligned':cycle<.88?'Bolt guides the round forward':
        cycle<.94?'Lever closed  /  ready':'Trigger  /  hammer falls'
    }else if(double){
      const pull=T.MathUtils.smoothstep(cycle,.08,.56)
      const drop=T.MathUtils.smoothstep(cycle,.56,.597)
      const reset=T.MathUtils.smoothstep(cycle,.72,.95)
      pistol.pose(pull-drop,pull,0,pull-reset)
      $('motion').textContent=cycle<.56?'Trigger draws the hammer and turns the cylinder':cycle<.72?'Hammer falls  /  one shot':'Release trigger to reset'
    }else{
      const progress=(start,end)=>T.MathUtils.smoothstep(cycle,start,end)
      const rise=progress(.05,.29)
      const release=progress(.37,.415)
      const swing=progress(.49,.65)-progress(.82,.98)
      ;(sideGate?gated:pistol).pose(rise-release,rise*(1-progress(.7,.82)),swing,progress(.31,.38)-progress(.44,.49))
      $('motion').textContent=cycle<.29?'Thumb pull  /  cylinder rotation':cycle<.49?'Trigger  /  hammer release':cycle<.82?(sideGate?'Loading gate':'Hinged frame'):'Closing the cylinder'
    }
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
    orbit.update()
    renderer.render(scene,camera)
  }
  return {toggle,draw,get active(){return active}}
}
