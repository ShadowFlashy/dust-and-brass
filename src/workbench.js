import * as T from 'three'
import {group,box,rod,card,batch,brass} from './art.js'
import {timber,metal} from './surfaces.js'

// A low bench in front of the player. A fresh squeeze by a grip picks it up.
export function workbench(world,models,mount){
  const desk=group(world)
  const frame=group(desk),iron=metal(0x514537)
  for(const x of [-.83,.112])for(const z of [-.83,-.25]){
    box(frame,timber(0x996c49),x,.434,z,.08,.87,.08)
    box(frame,iron,x,.74,z,.09,.05,.09)
  }
  for(let i=0;i<6;i++)box(frame,timber(i%2?0xe6b184:0xdbaa82),-.355,.878,-.214-i*.134,1.21,.06,.132)
  box(frame,timber(0x936340),-.355,.8,-.211,1.17,.102,.056)
  box(frame,0x44332a,-.335,.911,-.533,1.08,.005,.694)
  for(let i=0;i<6;i++)rod(frame,brass,-.674+i*.029,.938,-.301,.009,.05,'y',14)
  batch(frame,false)
  // Bake a soft contact shadow into a small transparent plane per resting prop.
  function shadow(stand,rifle){
    const c=document.createElement('canvas')
    c.width=rifle?768:256
    c.height=rifle?150:480
    const ink=c.getContext('2d')
    ink.filter='blur(8px)'
    ink.fillStyle='rgba(12,6,3,.78)'
    if(rifle){
      ink.fillRect(22,52,481,33)
      ink.beginPath()
      ink.moveTo(391,55);ink.lineTo(522,58);ink.lineTo(736,103)
      ink.lineTo(742,145);ink.lineTo(500,95);ink.lineTo(391,85);ink.fill()
    }else{
      ink.fillRect(167,81,24,226)
      ink.fillRect(151,259,50,73)
      ink.beginPath()
      ink.moveTo(152,318);ink.lineTo(181,351);ink.lineTo(86,379);ink.lineTo(79,326);ink.fill()
    }
    const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
    const shade=new T.Mesh(new T.PlaneGeometry(rifle?1.12:.238,rifle?.205:.45),mat)
    shade.rotation.x=-Math.PI/2
    shade.position.set(rifle?-.18:-.047,.915-stand.position.y,rifle?-.045:-.133)
    stand.add(shade)
    return shade
  }
  const spots=[[0,.025,-.32],[4,-.322,-.32],[3,-.17,-.758]]
  const items=spots.map(([mode,x,z])=>{
    const stand=group(desk,x,mode===3?.94:.935,z)
    const display=models[mode].gun.clone()
    display.rotation.z=-Math.PI/2
    display.position.z=-.048
    if(mode===3)display.rotation.y=Math.PI/2
    stand.add(display)
    const label=card(stand,0,.919-stand.position.y,.123,.251,.049,(ctx,w,h)=>{
      ctx.fillStyle='#281d16'
      ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#eed19a'
      ctx.font='bold 114px Georgia'
      ctx.textAlign='center'
      ctx.fillText(['TOP BREAK','','','LEVER RIFLE','SIDE GATE'][mode],w/2,h*.7,w*.93)
    })
    label.rotation.x=-Math.PI/2
    return {stand,display,mode,shade:shadow(stand,mode===3)}
  })
  let wasHeld=true
  function select(point,held,current){
    const fresh=held && !wasHeld
    wasHeld=held
    if(!fresh)return -1
    const handle=new T.Vector3(-.082,-.011,.166).applyQuaternion(mount.rig.quaternion).add(mount.rig.position)
    if(current!==2 && point.distanceTo(handle)<.092)return 2
    for(const item of items){
      if(point.distanceTo(item.stand.position)<.141)return current===item.mode || (current===1 && item.mode===0)?-2:item.mode
    }
    return -1
  }
  function show(vr,current){
    desk.visible=vr
    for(const {mode,display,shade} of items)shade.visible=display.visible=mode!==current && !(current===1 && mode===0)
  }
  function pointed(raycaster){
    for(const {mode,stand} of items)if(raycaster.intersectObject(stand,true).length)return mode
    return raycaster.intersectObject(mount.rig,true).length?2:-1
  }
  return {show,select,pointed}
}

// A magazine has to leave the feed before a new one can enter it.
export function magazineControls(mount){
  const {rig,magazine,spare,ring,rack}=mount
  let pulling=false,holding=false,release=false,swapAt=-1000,inserted=true,lastCount=12
  const local=new T.Vector3(),start=new T.Vector3()
  function reset(){
    pulling=holding=release=false
    swapAt=-1000
    inserted=true
    lastCount=12
    magazine.root.position.y=.103
  }
  function show(round,vr,t){
    const enabled=round.mode===2 && round.free
    spare.root.visible=rack.visible=enabled && vr
    if(!holding){
      spare.root.position.copy(rack.position)
      spare.root.quaternion.identity()
    }
    const amount=round.mode!==2?12:round.free?round.ammo:12-round.shots.length
    magazine.root.visible=round.mode!==2 || round.magazine
    if(!vr && enabled){
      // Animate the two key presses. In VR the controller supplies this pose.
      if(inserted!==round.magazine){
        inserted=round.magazine
        swapAt=t
      }
      const lift=T.MathUtils.smoothstep(t-swapAt,0,245)
      magazine.root.position.y=.103+.126*(inserted?1-lift:lift)
      magazine.root.visible=inserted || lift<1
      if(inserted)lastCount=amount
      magazine.count(lastCount)
    }else magazine.count(amount)
    ring.visible=enabled && round.needsStick
    ring.position.y=round.magazine?.364:.162
  }
  function track(round,grip,down,change){
    if(!round.free)return ''
    if(!down || !grip.visible){
      holding=pulling=release=false
      magazine.root.position.y=round.releasing?.124:.103
    }
    local.copy(grip.position).sub(rig.position).applyQuaternion(rig.quaternion.clone().invert())
    const near=Math.hypot(local.x,local.z+.041)<.094
    if(down && !release && grip.visible){
      if(round.magazine && round.needsStick){
        if(!pulling && near && local.y>.16 && local.y<.46){
          pulling=true
          start.copy(local)
        }
        if(pulling){
          const lift=Math.max(0,local.y-start.y)
          magazine.root.position.y=(round.releasing?.124:.103)+lift
          if(lift>.102){
            pulling=false
            release=true
            change()
          }
          return 'Lift the magazine straight up'
        }
      }else if(!round.magazine){
        const dist=grip.position.distanceTo(rack.position.clone().add(new T.Vector3(0,.14,0)))
        if(dist<.157)holding=true
        if(holding){
          spare.root.position.copy(grip.position)
          spare.root.quaternion.copy(rig.quaternion)
          spare.root.translateY(-.13)
          if(near && local.y>.155 && local.y<.364){
            holding=false
            release=true
            change()
          }
          return 'Seat the stick in the brass feed'
        }
      }
    }
    if(!round.magazine)return 'Release, then grip the spare on the right'
    if(round.needsStick)return 'Grip the stick and lift it out'
    return ''
  }
  return {reset,show,track}
}
