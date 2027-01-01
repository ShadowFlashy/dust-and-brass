import * as T from 'three'
import {group,shape,rod,rounded,batch} from './art.js'
import {ring,turn,screw} from './contours.js'
import {blueSteel,tempered,nickel,gunmetal,deep,caseSteel,aged,bright,umber,bronze} from './prop-finishes.js'

const ease=T.MathUtils.smoothstep
const closed=-.118, rear=-.058
const gateZ=-.077, gateY=-.015

// Draw each side wall in profile. The same cut-out runs through the brass,
// the inset lip and the engraved panel, leaving a continuous open edge.
function slot(outline,r){
  const u=-gateZ,y=gateY
  outline.moveTo(u-.021,y-r)
  outline.lineTo(u+.021,y-r)
  outline.absarc(u+.021,y,r,-Math.PI/2,Math.PI/2,false)
  outline.lineTo(u-.021,y+r)
  outline.absarc(u-.021,y,r,Math.PI/2,Math.PI*1.5,false)
  outline.closePath()
  return outline
}
function panel(p,mat,s,x,w,b,rect,hole){
  const [front,back,top,bottom]=rect
  const path=new T.Shape()
  path.moveTo(-front,top)
  path.lineTo(-back-.006,top)
  path.quadraticCurveTo(-back,top,-back,top-.008)
  path.lineTo(-back,bottom+.007)
  path.quadraticCurveTo(-back,bottom,-back-.007,bottom)
  path.lineTo(-front,bottom)
  path.closePath()
  if(s>0)path.holes.push(slot(new T.Path(),hole))
  const geo=new T.ExtrudeGeometry(path,{depth:w,curveSegments:12,bevelThickness:b,bevelSize:b,bevelSegments:3})
  geo.translate(0,0,-w/2).rotateY(Math.PI/2)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
    const u=(position.getZ(i)-front)/(back-front)
    uv.setXY(i,s===1?1-u:u,(position.getY(i)-bottom)/(top-bottom))
  }
  shape(p,geo,mat,s*x,0,0)
}

export function receiverWalls(body,scroll){
  for(const s of [-1,1]){
    panel(body,aged,s,.0163,.008,.001,[-.126,-.007,.018,-.033],.0116)
    panel(body,umber,s,.0213,.0005,.00032,[-.123,-.008,.013,-.0305],.0119)
    panel(body,scroll,s,.02195,.00064,.00026,[-.122,-.009,.012,-.0295],.0125)
    // The top rails frame empty space, with a dark inner edge for depth.
    rounded(body,bright,s*.016,.018,-.062,.009,.006,.136,.0024)
    rod(body,umber,s*.012,.0193,-.066,.001,.12,'z',10)
    screw(body,s*.016,.021,-.11,.0026,'y',s*.75)
    screw(body,s*.016,.021,-.018,.0025,'y',s*.37)
    rounded(body,gunmetal,s*.0115,.006,-.086,.0013,.021,.065,.0004)
    rounded(body,deep,s*.0116,-.0052,-.086,.0014,.002,.063,.0005)
    rounded(body,caseSteel,s*.0095,.008,-.032,.003,.022,.053,.001)
  }
  // Chamber mouth and the shadowed recess behind the carrier.
  rounded(body,deep,0,.005,-.121,.023,.027,.005,.0015)
  ring(body,tempered,0,.006,-.1183,.0086,.0011)
  ring(body,deep,0,.006,-.118,.0073,.0006)
  rounded(body,deep,0,-.029,-.081,.028,.004,.094,.001)
  rounded(body,deep,0,-.012,-.038,.023,.032,.043,.001)
  rounded(body,blueSteel,0,.014,-.029,.018,.009,.052,.002)
  rounded(body,tempered,0,.0184,-.031,.007,.0012,.038,.0005)
  screw(body,0,.019,-.02,.0024,'y',-.44)
  // Recessed blued-steel lining around the loading gate.
  const lining=slot(new T.Shape(),.0112)
  lining.holes.push(slot(new T.Path(),.00955))
  const rim=new T.ExtrudeGeometry(lining,{depth:.0025,bevelThickness:.00032,bevelSize:.0003,bevelSegments:2})
  rim.rotateY(Math.PI/2)
  shape(body,rim,gunmetal,.0193,0,0)
}

// Each mesh has its origin on the rim. A fired shell has an open mouth.
export function rifleRound(parent,live){
  const item=group(parent)
  turn(item,bright,0,0,0,'z',[[-.030,.0056],[-.0298,.006],[-.023,.00625],
    [-.005,.0064],[-.003,.0064],[-.0025,.0059],[-.002,.0072],[-.0004,.0072],[0,.0069],[0,0]],28)
  ring(item,bronze,0,0,-.0027,.006,.00032)
  rod(item,umber,0,0,.0001,.003,.00025,'z',20)
  rod(item,live?nickel:caseSteel,0,0,.0003,.0025,.0003,'z',20)
  if(live){
    turn(item,caseSteel,0,0,0,'z',[[-.041,0],[-.041,.003],[-.04,.004],
      [-.037,.00525],[-.034,.0056],[-.029,.0057]],24)
    ring(item,umber,0,0,-.0315,.0056,.00032)
  }else{
    rod(item,deep,0,0,-.0299,.0057,.00015,'z',24)
    ring(item,bright,0,0,-.0299,.0059,.00025)
    rod(item,deep,0,0,.0005,.00085,.00015,'z',10)
  }
  batch(item,false)
  return item
}

// The pose is driven by the lever, not an independent time loop. Only the
// released shell and the short loading assist continue moving on their own.
export function rifleAction(gun){
  const port=group(gun,.022,gateY,gateZ)
  const gate=group(port,-.002,0,-.0305)
  const leaf=slot(new T.Shape(),.00865)
  const geo=new T.ExtrudeGeometry(leaf,{depth:.0015,bevelThickness:.0004,bevelSize:.00045,bevelSegments:3})
  geo.rotateY(Math.PI/2)
  shape(gate,geo,blueSteel,-.00075,-gateY,.0305-gateZ)
  rounded(gate,tempered,.001,0,.031,.0016,.004,.042,.00075)
  for(let i=0;i<5;i++)rod(gate,gunmetal,.0016,0,.041+i*.002,.0005,.007,'y',10)
  const bolt=group(gun)
  rounded(bolt,blueSteel,0,.006,.029,.0198,.0185,.058,.003)
  rounded(bolt,gunmetal,0,.015,.029,.016,.005,.056,.0019)
  rounded(bolt,tempered,0,.0175,.023,.005,.0013,.043,.0006)
  for(const s of [-1,1])rod(bolt,nickel,s*.007,.017,.03,.00045,.05,'z',10)
  rounded(bolt,caseSteel,0,.013,.008,.005,.003,.022,.001)
  rod(bolt,nickel,0,.006,0,.0078,.001,'z',24)
  const carrier=group(gun)
  rounded(carrier,bronze,0,-.009,-.088,.020,.0047,.054,.001)
  for(const s of [-1,1]){
    rounded(carrier,aged,s*.0085,-.0046,-.088,.003,.010,.054,.001)
    rod(carrier,bright,s*.0085,.0003,-.088,.0011,.05,'z',12)
  }
  const spent=rifleRound(gun,false),feed=rifleRound(gun,true),incoming=rifleRound(gun,true)
  for(const part of [bolt,carrier,gate])batch(part,false)
  function pose(travel,{hasCase=false,returning=false,load=-1,flight=-1,offer=false}={}){
    const boltZ=T.MathUtils.lerp(closed,rear,ease(travel,0,.81))
    bolt.position.z=boltZ
    const lift=returning?ease(travel,.2,.52):ease(travel,.81,.99)
    carrier.position.y=-.016+.022*lift
    feed.visible=load<0 && !hasCase && (returning || travel>.72)
    feed.position.set(0,returning?.006:carrier.position.y,returning?boltZ-.001:rear-.001)
    spent.visible=hasCase || flight>=0
    spent.position.set(0,.006,boltZ-.001)
    spent.rotation.set(0,0,0)
    if(flight>=0)throwCase(spent,flight)
    // The gate pivots into the side and returns as the rim clears it.
    const inset=load<0?(offer?.27:0):.27+.73*ease(load,0,.3)-ease(load,.91,1)
    // The thin spring plate flexes clear before the rim enters. Recess
    // the carrier while the loading gate is being pressed.
    gate.rotation.y=-.109*inset
    gate.position.x=-.002-.027*inset
    carrier.visible=inset<.15
    incoming.visible=load>=0 && load<1
    if(incoming.visible){
      const inwards=ease(load,.1,.77),forward=ease(load,.6,.975)
      incoming.position.set(.051-.048*inwards,gateY,-.045-.020*inwards-.061*forward)
      incoming.rotation.y=.57*(1-ease(load,.26,.81))
    }
  }
  pose(0)
  return {port,pose}
}

// Same trajectory for a replay frame and a detached shell in the range.
export function throwCase(item,seconds){
  const t=seconds
  item.position.set(.42*t,.006+1.94*t-4.905*t*t,rear-.016+.32*t)
  item.rotation.set(-t*14,t*5,t*7)
  item.translateZ(.015)
}

// Store the rifle's pose once so the case can fall independently after
// release, even if the player immediately turns the controller away.
export function spentCases(world){
  const pool=Array.from({length:4},()=>{
    const origin=group(world)
    origin.visible=false
    return {origin,item:rifleRound(origin,false)}
  })
  let slot=0
  return {
    release(gun,t){
      const p=pool[slot++%pool.length]
      p.origin.position.copy(gun.position)
      p.origin.quaternion.copy(gun.quaternion)
      p.origin.visible=true
      p.start=t
    },
    update(t){
      for(const p of pool){
        if(!p.origin.visible)continue
        const elapsed=(t-p.start)/1000
        throwCase(p.item,elapsed)
        const height=p.origin.position.y+offset.copy(p.item.position).applyQuaternion(p.origin.quaternion).y
        if(height<.014 || elapsed>.94)p.origin.visible=false
      }
    },
    clear(){for(const p of pool)p.origin.visible=false}
  }
}
const offset=new T.Vector3()
