import * as T from 'three'
import {ammoCase} from './ammo-case.js'
import {group,shape} from './art.js'

const up=new T.Vector3(0,1,0),axisX=new T.Vector3(1,0,0)
const upright=new T.Quaternion().setFromAxisAngle(axisX,-Math.PI/2)
const ease=T.MathUtils.smoothstep

// Small broken arcs leave the opening visible. Show the destination only
// after pickup, so there is never a choice between two identical prompts.
export function accent(parent,radius){
  const root=group(parent)
  const mat=new T.MeshBasicMaterial({color:0xffd787,transparent:true,opacity:.9,depthWrite:false})
  for(let i=0;i<4;i++){
    const arc=shape(root,new T.TorusGeometry(radius,.00115,6,12,.87),mat,0,0,0)
    arc.rotation.z=i*Math.PI/2-.435
    arc.castShadow=arc.receiveShadow=false
  }
  root.visible=false
  return {root,mat}
}

// Distances and orientations in the range's local frame, including after
// the range has been recentered. The only world transforms are on sockets.
export function resupply(world,cylinder){
  const kit=ammoCase(world,cylinder),supply=accent(world,.035),socket=accent(world,.024)
  const origin=new T.Vector3(),seat=new T.Vector3(),out=new T.Vector3(),pick=new T.Vector3()
  const seatQ=new T.Quaternion(),offset=new T.Quaternion(),receiveQ=new T.Quaternion()
  const start=new T.Vector3(),startQ=new T.Quaternion()
  let carrying=false,wait=false,hover=false,active=false,single=false,rifle=false
  let insert=-1,raised=0,grabbed=-1,visibleItem=null,grasp=null
  const toLocal=(obj,q)=>q.copy(world.quaternion).invert().multiply(obj.getWorldQuaternion(offset))
  function drop(){
    carrying=hover=false
    wait=true
    grasp=null
  }
  function reset(){
    drop()
    active=wait=false
    insert=-1
    raised=0
    kit.loader.root.visible=kit.single.visible=kit.long.visible=kit.heads.visible=kit.root.visible=false
    supply.root.visible=socket.root.visible=false
  }
  function stand(vr,left,cam,amount){
    const c=kit.root
    if(vr){
      c.position.set(left?.149:-.185,.9138,-.377)
      c.rotation.set(0,left?-.115:.115,0)
    }else{
      // Bring the same case into the desktop camera for the reload.
      const k=Math.max(1,1.44/cam.aspect)
      c.position.set(cam.position.x-.198,cam.position.y-.198-.28*(1-amount),cam.position.z-.464*k)
      c.rotation.set(.34,.34,-.03,'YXZ')
    }
  }
  function bench(){
    reset()
    stand(true,false)
    kit.root.visible=true
    kit.pose(1,false)
    kit.loader.root.visible=kit.loader.rounds.visible=true
    kit.loader.root.position.copy(world.worldToLocal(kit.anchor.getWorldPosition(origin)))
    toLocal(kit.anchor,kit.loader.root.quaternion)
  }
  function socketPose(port){
    const target=single?port:cylinder
    seat.copy(world.worldToLocal(target.getWorldPosition(origin)))
    toLocal(single?port.parent:cylinder,seatQ)
    if(!single){
      out.set(0,0,1).applyQuaternion(seatQ)
      seat.addScaledVector(out,.021)
    }else if(rifle){
      out.set(1,0,0).applyQuaternion(seatQ)
    }else{
      out.set(0,0,1).applyQuaternion(seatQ)
      seat.addScaledVector(out,.007)
    }
    receiveQ.copy(seatQ)
    if(rifle)receiveQ.multiply(offset.setFromAxisAngle(up,.57))
  }
  function begin(t){
    if(insert>=0)return
    insert=t
    if(visibleItem){
      start.copy(visibleItem.position)
      startQ.copy(visibleItem.quaternion)
    }
    carrying=false
    wait=true
  }
  function hand(grip,held,finish,t,side,port,pickup){
    if(!held || !grip.visible){carrying=false;wait=false}
    if(insert>=0)return 'Seating ammunition'
    if(wait)return 'Release the grip for the next round'
    const near=active && raised>.78 && grip.visible && grip.position.distanceTo(pick)<.135
    if(near && !hover)pickup(false)
    hover=near
    if(held && near && !carrying){
      carrying=true
      grabbed=t
      pickup(true)
    }
    if(!carrying)return near?'Squeeze to pick up':'Look down '+side+' • Take '+(single?'a round':'the loader')+' from the case'
    // Keep the controllers apart. The last few centimetres are assisted.
    socketPose(port)
    const distance=grip.position.distanceTo(seat)
    if(t-grabbed>75 && distance<(rifle?.09:single?.088:.115)){
      finish()
      return 'Seating ammunition'
    }
    return rifle?'Bring it to the right loading gate':single?'Bring it to the side gate':'Lower the loader onto the open cylinder'
  }
  function update(t,dt,round,vr,left,cam,port,grip,progress){
    const open=round.open
    single=round.single
    rifle=round.mode===3
    const desktop=!vr
    raised=T.MathUtils.clamp(raised+(open?1:-1)*dt*3.65,0,1)
    active=open
    kit.root.visible=(vr || raised>0) && round.mode!==2 && round.free
    kit.long.visible=kit.single.visible=kit.loader.root.visible=supply.root.visible=socket.root.visible=false
    kit.heads.visible=!single && round.mode!==2 && raised>0 && (!open || progress>=.78)
    grasp=null
    if(!kit.root.visible)return
    stand(vr,left,cam,ease(raised,0,1))
    kit.pose(raised,single)
    if(!open || raised<.46){
      if(!open){carrying=false;insert=-1}
      return
    }
    socketPose(port)
    pick.copy(world.worldToLocal(kit.anchor.getWorldPosition(origin)))
    const item=rifle?kit.long:single?kit.single:kit.loader.root
    visibleItem=item
    kit.loader.rounds.visible=true
    item.visible=true
    item.position.copy(pick)
    toLocal(kit.anchor,item.quaternion)
    const inserting=progress>=0
    if(!inserting)insert=-1
    const sign=left?1:-1
    if(carrying && !inserting){
      // Hold the exposed end between thumb and forefinger. Point it at
      // the moving opening as it approaches, not at a fixed world point.
      const distance=grip.position.distanceTo(seat)
      const lift=ease(t-grabbed,0,115)
      const align=1-ease(distance,.085,.245)
      item.position.lerp(grip.position,lift)
      item.quaternion.slerp(upright,lift)
      item.rotateZ(sign*.29*(1-align)*lift)
      item.quaternion.slerp(receiveQ,align)
      grasp={item,single}
    }else if(inserting){
      const p=progress
      const enter=desktop?.57:.25
      const a=ease(p,0,enter)
      const seatIn=ease(p,enter,.80)
      const withdraw=ease(p,.80,1)
      if(!desktop){item.position.copy(start);item.quaternion.copy(startQ)}
      if(!single){
        origin.copy(seat).addScaledVector(out,.049-.042*seatIn+.086*withdraw)
        kit.loader.rounds.visible=p<.78
      }else if(!rifle)origin.copy(seat).addScaledVector(out,.048-.054*seatIn)
      else{
        // Hand off to the rifle's own moving cartridge at the edge of its gate.
        origin.set(.029,0,.032).applyQuaternion(seatQ).add(seat)
        item.visible=p<enter
      }
      item.position.lerp(origin,a)
      if(desktop)item.position.y+=Math.sin(a*Math.PI)*.057
      item.quaternion.slerp(receiveQ,a)
      if(single && !rifle && p>.79)item.visible=false
      if(p<(rifle?enter:single?.78:.97))grasp={item,single,approach:desktop?ease(p,0,.19):1}
    }else if(vr){
      supply.root.visible=!wait && raised>.87
      supply.root.position.copy(pick)
      supply.root.quaternion.copy(item.quaternion)
      supply.root.rotateX(.48)
      supply.root.scale.setScalar((single?.69:1)*(hover?1.13:1+.05*Math.sin(t*.005)))
      supply.mat.opacity=hover?1:.72+.18*Math.sin(t*.005)
      supply.mat.color.setHex(hover?0xfff3ca:0xffc15e)
    }
    if(vr && carrying && !inserting){
      socket.root.visible=true
      socket.root.position.copy(seat).addScaledVector(out,.004)
      socket.root.quaternion.copy(seatQ)
      socket.root.scale.setScalar(single?.72:1.04)
      if(rifle){socket.root.rotateY(Math.PI/2);socket.root.scale.set(1.46,.65,1)}
    }
  }
  return {reset,bench,begin,hand,update,drop,get grasp(){return grasp}}
}
