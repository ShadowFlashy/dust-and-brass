import * as T from 'three'
import {group,shape,rod,rounded,batch} from './art.js'
import {loft,sculpt,boss,ring,sweep,strut,turn,screw} from './contours.js'
import {blueSteel,tempered,nickel,gunmetal,deep,caseSteel,aged,bright,umber,oiled,engraving} from './prop-finishes.js'

// The stock and the forearm taper in both directions. The end of the comb
// dips into the wrist, while the curved brass plate follows the shoulder.
function furniture(body){
  loft(body,oiled,[
    [.003,.014,.006,-.043],[.024,.018,.002,-.049],[.045,.0175,-.009,-.058],
    [.075,.0169,-.021,-.068],[.102,.0175,-.032,-.080],
    [.121,.018,-.039,-.088],[.130,.0183,-.041,-.091],
    [.136,.0184,-.039,-.094],[.144,.0187,-.033,-.097],[.152,.019,-.032,-.1],
    [.178,.02,-.037,-.111],[.217,.0214,-.045,-.126],
    [.254,.022,-.052,-.14],[.287,.0223,-.059,-.153,.006],
    [.315,.0216,-.064,-.165,.014],[.337,.0202,-.068,-.174,.018]
  ],.83,36)
  const plate=loft(body,bright,[
    [.334,.0204,-.067,-.1745,.018],[.335,.0209,-.0667,-.175,.018],
    [.339,.0208,-.0667,-.175,.018],[.341,.0201,-.067,-.175,.018],
    [.342,.019,-.068,-.174,.018],[.343,.012,-.084,-.157,.008],
    [.344,0,-.121,-.121]
  ],.81,36)
  // Pull the centre of the back face in to match the crescent at the edge.
  const g=plate.geometry,v=g.attributes.position
  for(let i=5*37;i<v.count;i++)v.setZ(i,v.getZ(i)-(i<6*37?.011:.019))
  g.computeVertexNormals()
  sculpt(body,bright,[[.277,-.056],[.337,-.067],[.337,-.071],[.279,-.059]],.010,.0008)
  screw(body,0,-.0597,.299,.0038,'y',.16)
  loft(body,oiled,[
    [-.4,.016,.001,-.034],[-.387,.018,.002,-.036],[-.36,.0186,.002,-.037],
    [-.275,.0204,.002,-.038],[-.223,.0206,.002,-.039],[-.169,.0208,.003,-.039],
    [-.139,.0204,.003,-.038],[-.128,.019,.002,-.037]
  ],.76)
  loft(body,aged,[[-.411,0,-.016,-.016],[-.410,.0183,.001,-.035],
    [-.408,.0192,.002,-.036],[-.386,.0192,.0025,-.0368],[-.384,.016,.001,-.035]],.72)
  for(const z of [-.407,-.39])loft(body,bright,[[z-.0009,.01924,.0026,-.037],[z+.0009,.01924,.0026,-.037]],.72)
  for(const [z,y] of [[-.397,-.037],[.231,-.131]]){
    rod(body,gunmetal,0,y, z,.004,.014,'y',16)
    rod(body,tempered,0,y-.006,z,.0037,.035,'x',18)
    sweep(body,blueSteel,[[-.015,y-.006,z],[-.018,y-.012,z],[-.014,y-.016,z],[0,y-.016,z],[.014,y-.016,z],[.018,y-.012,z],[.015,y-.006,z]],.00155)
  }
}

const scroll=engraving('side-engraving',(c,cut)=>{
  cut('M20 20 H1004 V492 H20 Z M34 35 H990 V477 H34 Z',4)
  for(let i=0;i<4;i++){
    c.save()
    c.translate(i%2?1024:0,i>1?512:0)
    c.scale(i%2?-1:1,i>1?-1:1)
    cut('M56 228 C87 65 254 26 351 123 S300 263 243 211 C184 149 250 100 284 132 C309 158 283 187 268 165',6)
    cut('M86 147 Q111 62 175 66 Q118 51 84 78 L59 53 L62 120 Q68 97 111 86 L86 147')
    cut('M143 103 Q91 172 121 213 Q138 241 170 219 Q194 198 174 180 Q151 164 152 193',5)
    cut('M175 89 Q138 125 142 150 Q158 124 201 104 Q171 134 194 176 Q191 125 234 95 Z')
    cut('M273 72 Q418 46 460 180 Q389 85 368 116 Q461 174 433 225 Q389 114 273 72')
    for(let k=0;k<8;k++)cut('M'+(230+k*9)+' 66l12 -10',2)
    c.restore()
  }
  cut('M399 256 Q479 224 512 108 Q545 224 625 256 Q545 288 512 404 Q479 288 399 256 Z',6)
  cut('M452 256 L512 179 L572 256 L512 333 Z M483 256 L512 225 L541 256 L512 287 Z',5)
})

function receiver(body){
  const receiver=sculpt(body,aged,[[-.141,.014],[-.132,.019],[-.019,.019],[-.008,.018,.015,.013,.028,.006],
    [.057,-.007],[.055,-.059],[.009,-.044],[-.016,-.04,-.034,-.051,-.047,-.053],
    [-.059,-.053,-.063,-.035,-.075,-.035],[-.135,-.035],[-.141,-.032]],.039,.0022)
  // Blend the shoulders down into the narrower, oval wrist behind the hammer.
  const {position,normal,uv}=receiver.geometry.attributes
  for(let i=0;i<position.count;i++){
    const z=position.getZ(i),x=position.getX(i),y=position.getY(i)
    const blend=T.MathUtils.smoothstep(z,.029,.060)
    const edge=T.MathUtils.smoothstep(Math.abs(x),.008,.022)
    const height=(y+.015+z*.37)/.027
    const width=1-blend*(.115+.19*height*height)
    position.setXYZ(i,x*width,y-.0018*blend*edge*height,z)
    // Keep the bevel normals continuous across the broad side faces.
    const n=new T.Vector3().fromBufferAttribute(normal,i)
    n.z+=Math.abs(n.x)*.21*blend
    n.y+=Math.abs(n.x)*.23*blend*height
    n.normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
    uv.setXY(i,z*7+x*3,y*8+x*5)
  }
  // Brass tang sits on top of the wood, under the hammer.
  sculpt(body,bright,[[.01,.012],[.051,-.005,.112,-.035],[.11,-.039],[.043,-.013],[.011,.005]],.012,.001)
  for(const [z,y] of [[.067,-.0126],[.1,-.0277]])screw(body,0,y,z,.0033,'y',.48)
  const bed=rounded(body,gunmetal,0,.009,.023,.016,.005,.046,.002)
  bed.rotation.x=.39
  for(const s of [-1,1]){
    sweep(body,bright,[[.009*s,.0186,-.002],[.009*s,.0119,.016],[.009*s,.0004,.04],[.006*s,-.0129,.065]],.00145)
  }
  for(const s of [-1,1]){
    const panel=[[-.125,.012],[-.014,.012],[-.005,.011,.002,.001],[.002,-.021],[-.007,-.029,-.021,-.03],[-.124,-.03]]
    sculpt(body,umber,panel,.0015,.0006).position.x=s*.0206
    sculpt(body,aged,panel,.0011,.00038).position.x=s*.0212
    const inlay=shape(body,new T.PlaneGeometry(.099,.037),scroll,s*.02217,-.009,-.071)
    inlay.rotation.y=s*Math.PI/2
    for(const [z,y,r] of [[-.132,-.013,.00285],[-.01,-.01,.0043],[.025,-.012,.0036],[-.048,-.043,.0041]]){
      const x=s*(z===-.01?.0222:.0213)
      boss(body,x,y,z,r)
    }
  }
  // Twin rails leave the sliding steel piece visible from above.
  for(const s of [-1,1]){
    rounded(body,bright,s*.016,.018,-.061,.009,.006,.136,.0024)
    rod(body,umber,s*.012,.0193,-.066,.001,.12,'z',10)
    screw(body,s*.016,.021,-.108,.0026,'y',s*.75)
    screw(body,s*.016,.021,-.018,.0025,'y',s*.37)
  }
  rounded(body,deep,0,.019,-.06,.0239,.002,.122,.00065)
  rounded(body,blueSteel,0,.02,-.111,.021,.005,.028)
  for(let i=0;i<6;i++)rod(body,tempered,0,.0224,-.122+i*.003,.00054,.016,'x',8)
}

function barrel(body){
  const oct=rod(body,gunmetal,0,.006,-.42,.011,.59,'z',8,.01345)
  oct.geometry.rotateY(Math.PI/8)
  // Keep the eight planes of the barrel distinct from the round tube below.
  const flat=oct.geometry.toNonIndexed()
  flat.computeVertexNormals()
  oct.geometry.dispose();oct.geometry=flat
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
    strut(body,blueSteel,[x*.011,.006+y*.011,-.714],[x*.01345,.006+y*.01345,-.138],.00047)
  }
  rod(body,blueSteel,0,-.016,-.42,.0098,.578,'z',28)
  turn(body,tempered,0,-.016,0,'z',[[-.714,0],[-.714,.007],[-.713,.0096],[-.709,.01],[-.706,.009]],24)
  ring(body,tempered,0,.006,-.715,.0093,.00056)
  rod(body,deep,0,.006,-.7152,.007,.0008,'z',24)
  ring(body,caseSteel,0,.006,-.7157,.0068,.00047)
  // A small strap sits between the two profiles near the tip.
  rod(body,tempered,0,-.016,-.628,.0118,.014,'z',24)
  rounded(body,gunmetal,0,-.004,-.628,.014,.012,.014)
  screw(body,.0099,-.012,-.628,.0024)
  sculpt(body,blueSteel,[[-.697,.016],[-.695,.018],[-.679,.018],[-.675,.016]],.013,.0007)
  sculpt(body,tempered,[[-.695,.018],[-.683,.026],[-.68,.026],[-.68,.017]],.002,.00065)
  rod(body,bright,0,.026,-.682,.0014,.004,'z',12)
  sculpt(body,blueSteel,[[-.23,.017],[-.218,.022],[-.203,.022],[-.169,.029],[-.166,.021],[-.203,.018]],.012,.00067)
  for(let j=0;j<5;j++)rod(body,tempered,0,.0214+j*.001,-.202+j*.005,.0013,.016,'x',10)
  for(const s of [-1,1])rounded(body,gunmetal,.005*s,.028,-.168,.0064,.009,.003,.0013)
}

function leverLoop(lever){
  // Separate openings for the index finger and the other three fingers.
  // Local origin is the hinge, so neither the loop nor its spine slides off.
  const hoop=(pts,r)=>{
    const mesh=sweep(lever,blueSteel,pts.map(([z,y])=>[0,y,z]),r,38)
    mesh.scale.x=1.48
  }
  hoop([[.001,.002],[.006,-.013],[.012,-.021],[.023,-.026],[.041,-.027],
    [.055,-.022],[.061,-.012],[.057,-.002],[.041,.005],[.009,.003],[.001,.002]],.0033)
  hoop([[.056,-.004],[.074,-.008],[.105,-.019],[.136,-.032],[.145,-.038],
    [.145,-.052],[.136,-.061],[.122,-.062],[.087,-.049],[.064,-.039],
    [.055,-.027],[.055,-.021]],.00365)
  sculpt(lever,blueSteel,[[-.009,.008],[.014,.009],[.025,-.002],[.01,-.011],[-.008,-.002]],.012,.0015)
  rod(lever,caseSteel,0,0,0,.008,.023,'x',22)
}

export function rifle(parent){
  const gun=group(parent),body=group(gun)
  furniture(body)
  receiver(body)
  barrel(body)
  const lever=group(gun,0,-.043,-.048)
  leverLoop(lever)
  lever.scale.y=1.18
  const trigger=group(gun,0,-.041,-.015)
  sculpt(trigger,caseSteel,[[-.004,.003],[-.002,-.012,-.005,-.021,-.011,-.023],
    [.001,-.022,.004,-.009,.004,.003]],.005,.00085)
  const hammer=group(gun,0,.003,.016)
  sculpt(hammer,caseSteel,[[-.009,-.006],[-.009,.019],[-.004,.022],[.002,.021],
    [.012,.022,.014,.026,.018,.032],[.023,.03],[.022,.024,.014,.02,.01,.012],[.009,-.008]],.011,.0013)
  const pad=group(hammer,0,.027,.016)
  pad.rotation.x=-.59
  rounded(pad,tempered,0,0,0,.014,.0048,.018,.0018)
  for(let i=-4;i<=4;i++)rod(pad,nickel,0,.0024,i*.0017,.00046,.012,'x',8)
  const slide=group(gun,0,.017,-.052)
  rounded(slide,blueSteel,0,0,0,.021,.014,.088,.004)
  rounded(slide,tempered,0,.0063,0,.013,.002,.076,.0009)
  for(const s of [-1,1])rod(slide,nickel,s*.007,.0059,0,.00057,.075,'z',10)
  screw(slide,0,.0074,.022,.0026,'y',-.44)
  const port=group(gun,.0222,-.01,-.077)
  const portShape=[[-.023,.007],[.019,.007],[.03,.007,.03,-.007,.019,-.007],[-.023,-.007],[-.028,-.007,-.028,.007,-.023,.007]]
  sculpt(port,deep,portShape,.0015,.0006)
  const gate=group(port,.0017,0,-.023)
  sculpt(gate,tempered,portShape,.0014,.00045).position.z=.023
  gate.children[0].scale.set(1,.79,.94)
  rod(gate,blueSteel,.0008,0,.024,.0019,.034,'z',16)
  for(const part of [body,lever,hammer,slide,trigger,gate])batch(part,false)
  gun.traverse(m=>{m.castShadow=false})
  function pose(travel,ready,press,open=0){
    gate.rotation.y=-open*.34
    lever.rotation.x=travel*1.14
    hammer.rotation.x=Math.max(ready,T.MathUtils.smoothstep(travel,.02,.64))*.96
    trigger.rotation.x=-press*.56
    slide.position.z=-.052+.051*travel
  }
  return {gun,pose,port,lever}
}
