import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {grain,metal,solid,timber} from './surfaces.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Every prop starts as a handful of simple solids. Batch static pieces once.
export function group(parent,x=0,y=0,z=0) {
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
export function shape(parent,geo,color,x,y,z) {
  const mat=color.isMaterial?color:solid(color)
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.castShadow=m.receiveShadow=true
  parent.add(m)
  return m
}
export function box(p,c,x,y,z,w,h,d){
  const geo=new T.BoxGeometry(w,h,d)
  if(c.name==='timber')grain(geo,w,h,d)
  return shape(p,geo,c,x,y,z)
}
function rounded(p,c,x,y,z,w,h,d,r=.002){
  return shape(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
}
export function rod(p,c,x,y,z,r,h,axis='y',sides=12,rTop=r) {
  const m=shape(p,new T.CylinderGeometry(rTop,r,h,sides),c,x,y,z)
  if(axis==='z') m.rotation.x=Math.PI/2
  if(axis==='x') m.rotation.z=-Math.PI/2
  return m
}
export function ball(p,c,x,y,z,w,h=w,d=w,sub=0) {
  const m=shape(p,new T.IcosahedronGeometry(1,sub),c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
const mergeParts=new URLSearchParams(location.search).get('batch')!=='off'
export function batch(root,shadows=true) {
  // A repeatable desktop comparison, with the same shadow settings.
  if(!mergeParts) {
    root.traverse(m=>{if(m.isMesh) m.castShadow=m.receiveShadow=shadows})
    return
  }
  // A draw call can share one surface finish. Preserve UVs and put the
  // individual tints in vertex colours, then merge each finish separately.
  const sets=new Map()
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  root.traverse(m=>{
    if(!m.isMesh)return
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,m.matrixWorld))
    const data=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    const c=m.material.color
    for(let i=0;i<data.count;i++)data.setXYZ(i,c.r,c.g,c.b)
    geo.setAttribute('color',data)
    const key=m.material.name
    if(!sets.has(key))sets.set(key,{material:m.material.clone(),pieces:[]})
    sets.get(key).pieces.push(geo)
    m.geometry.dispose()
  })
  root.clear()
  for(const {material,pieces} of sets.values()){
    material.vertexColors=true
    material.color.set(0xffffff)
    const m=shape(root,mergeGeometries(pieces),material,0,0,0)
    m.castShadow=m.receiveShadow=shadows
  }
}
export function card(p,x,y,z,w,h,paint) {
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=Math.round(1024*h/w)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mesh=shape(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}),x,y,z)
  mesh.castShadow=false
  mesh.paint=fn=>{fn(canvas.getContext('2d'),canvas.width,canvas.height);map.needsUpdate=true}
  if(paint) mesh.paint(paint)
  return mesh
}
export const ink=metal(0x434950), brass=metal(0xe4b464), wood=timber(0xd88659)
const nickel=metal(0xb9bec1),iron=metal(0x73787b), blue=metal(0x34383d)

// Decorative, articulated game props in local coordinates. Their animation
// reads the game state. No mesh controls when a shot is allowed.
function rim(p,m,x,y,z,r,thickness,axis='z'){
  const ring=shape(p,new T.TorusGeometry(r,thickness,6,40),m,x,y,z)
  if(axis==='x')ring.rotation.y=Math.PI/2
  if(axis==='y')ring.rotation.x=Math.PI/2
  return ring
}
function curved(p,m,points,r){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return shape(p,new T.TubeGeometry(path,24,r,8),m,0,0,0)
}
function bolt(p,x,y,z,r,axis='x'){
  rod(p,nickel,x,y,z,r,r*.44,axis,12)
  const slot=box(p,blue,x,y,z,axis==='x'?r*.5:r*1.44,r*.24,axis==='x'?r*1.44:r*.5)
  slot.rotation[axis]=.45
}
function wheel(p,x,y,z,r,count,axis){
  const hub=group(p,x,y,z)
  const gear=group(hub)
  if(axis==='x')gear.rotation.y=Math.PI/2
  rod(gear,iron,0,0,0,r,.014,'z',36)
  rod(gear,blue,0,0,0,r*.78,.016,'z',36)
  rim(gear,brass,0,0,.009,r*.8,.002)
  for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count
    box(gear,nickel,r*Math.cos(a),r*Math.sin(a),0,r*.21,3*r/count,.013).rotation.z=a
    if(i%3===0)rod(gear,brass,r*.56*Math.cos(a),r*.56*Math.sin(a),0,.003,.018,'z',8)
  }
  rod(gear,brass,0,0,0,r*.34,.021,'z',12)
  bolt(gear,0,0,.011,r*.17,'z')
  batch(hub,false)
  return hub
}

export function revolver(parent,gated=false) {
  const gun=group(parent),fixed=group(gun)
  const hinge=group(gun,0,-.032,-.085)
  const frame=group(hinge,0,.032,.085)
  // The axis through the upper chamber follows the controller ray.
  const metalwork=group(frame,0,.02,0)
  rod(metalwork,ink,0,0,-.183,.013,.222,'z',40,.011)
  for(const z of [-.29,-.103,-.097,-.09])rod(metalwork,iron,0,0,z,.0136,.002,'z',40)
  rod(metalwork,0x080808,0,0,-.2942,.008,.001,'z',24)
  rim(metalwork,nickel,0,0,-.2946,.0088,.00075)
  rounded(metalwork,nickel,0,.015,-.273,.003,.01,.021)
  if(!gated)rounded(frame,ink,0,.031,-.18,.012,.009,.182)
  if(gated){
    rod(frame,iron,.011,.002,-.177,.006,.173,'z',20)
    for(const z of [-.11,-.246])rounded(frame,iron,.006,.008,z,.017,.02,.012)
  }
  else rounded(frame,iron,0,.003,-.149,.018,.021,.129)
  if(!gated)rod(frame,ink,0,-.032,-.085,.012,.048,'x',32)
  if(!gated)for(const side of [-1,1])bolt(frame,side*.025,-.032,-.085,.007)
  rounded(frame,ink,0,.035,-.047,.024,.009,.101)
  rounded(fixed,blue,0,-.035,-.043,.032,.011,.11)
  rounded(frame,iron,0,-.002,-.09,.037,.071,.016,.005)
  rounded(fixed,ink,0,-.005,.005,.045,.072,.036,.009)
  rod(fixed,gated?brass:ink,0,0,-.008,gated?.026:.033,.014,'z',40)
  rod(fixed,nickel,0,0,-.015,.031,.002,'z',40)
  for(const s of [-1,1]) {
    rounded(fixed,iron,s*.012,.033,.008,.01,.014,.025)
    rod(fixed,iron,s*.023,0,.006,.008,.003,'x',18)
    for(const [y,z] of [[0,.006],[-.021,.001]])bolt(fixed,s*.024,y,z,.0037)
    rod(frame,brass,s*.011,.039,-.047,.0007,.088,'z',8)
    // Paired inlaid lines along the side plates.
    for(const h of [-.029,-.026])rod(fixed,brass,s*.022,h,.005,.00055,.022,'z',8)
  }
  const cylinder=group(hinge,0,.032,.037)
  rod(cylinder,gated?ink:iron,0,0,0,.031,.061,'z',60)
  for(const z of [-.03,.03])rim(cylinder,nickel,0,0,z,.0307,.0008)
  // Chamber recesses, rim highlights and a six-point extractor detail.
  for(let i=0;i<6;i++){
    const sector=group(cylinder)
    sector.rotation.z=i*Math.PI/3
    rod(sector,0x090908,0,.02,.0306,.0083,.0006,'z',24)
    rim(sector,nickel,0,.02,.031,.0086,.00055)
    box(sector,nickel,0,.008,.0316,.004,.009,.0016)
    const flute=group(cylinder)
    flute.rotation.z=(i+.5)*Math.PI/3
    // Recessed-looking panels with a polished edge.
    rounded(flute,ink,0,.0305,-.009,.013,.002,.042,.001)
    rod(flute,nickel,.006,.03065,-.009,.00048,.04,'z',6)
    rounded(flute,blue,0,.031,.02,.005,.0015,.008)
    rod(flute,brass,0,.031,.025,.0012,.001,'y',10)
  }
  bolt(cylinder,0,0,.033,.006,'z')
  const outline=[[.004,-.03],[.023,-.015],[.041,-.027],[.052,-.055],[.066,-.095],[.086,-.113],[.084,-.127],[.028,-.127],[.017,-.116],[.015,-.079],[.006,-.056],[-.005,-.043]]
  panel(fixed,iron,outline,.035,.003)
  const stocks=panel(fixed,timber(0xde8f55),outline,.041,.004)
  stocks.scale.set(1,.943,.946)
  stocks.position.set(0,-.003,.002)
  for(const s of [-1,1]){
    rod(fixed,brass,s*.024,-.075,.038,.007,.002,'x',20)
    bolt(fixed,s*.025,-.075,.038,.004)
  }
  curved(fixed,iron,[[0,-.036,-.067],[0,-.057,-.054],[0,-.062,-.023],[0,-.054,-.008],[0,-.039,-.004]],.0033)
  const trigger=group(gun,0,-.035,-.023)
  curved(trigger,nickel,[[0,0,0],[0,-.01,-.002],[0,-.017,-.008],[0,-.02,-.015]],.0033)
  const hammer=group(gun,0,.008,.018)
  rounded(hammer,iron,0,.016,.004,.012,.042,.014,.004).rotation.x=.26
  rounded(hammer,nickel,0,.034,.018,.016,.008,.032).rotation.x=-.26
  for(let i=0;i<7;i++)box(hammer,ink,0,.036+i*.0008,.012+i*.003,.015,.0016,.0012)
  const gate=group(gun,.023,-.01,-.006)
  rounded(gate,brass,.004,.014,0,.012,.027,.014,.004)
  bolt(gate,.008,.01,0,.003)
  gate.visible=gated
  const port=rod(gun,0x15120c,.025,.008,-.002,.007,.01,'z',24)
  port.visible=gated
  if(gated){
    for(const s of [-1,1])rounded(fixed,brass,s*.022,-.019,-.002,.004,.024,.032)
    curved(fixed,brass,[[0,-.04,.026],[0,-.074,.051],[0,-.11,.079],[0,-.124,.083]],.003)
  }
  const latch=group(gun,0,.024,.004)
  latch.visible=!gated
  rounded(latch,iron,0,.013,-.008,.032,.01,.025)
  for(const s of [-1,1])rounded(latch,iron,s*.013,.005,-.004,.006,.019,.016)
  for(const part of [fixed,frame,cylinder,hammer,trigger,latch])batch(part,false)
  gun.traverse(m=>{m.castShadow=false})
  // Top break: one pivot carries the barrel, upper frame and cylinder.
  function pose(travel,index,swing,press){
    hammer.rotation.x=travel*.98
    trigger.rotation.x=-press*.56
    cylinder.rotation.z=index*Math.PI/3
    latch.rotation.x=Math.min(1,swing*6)*.57
    gate.rotation.z=-swing*1.6
    hinge.rotation.x=gated?0:-1.24*T.MathUtils.smoothstep(swing,.1,1)
  }
  pose(0,0,0,0)
  return {gun,hammer,cylinder,pose,port}
}

// Separate the planted feet, the yawing fork and the tilting barrel assembly.
// The latter two share a pivot but only the fork turns about the vertical.
export function gatling(parent) {
  const feet=group(parent),fork=group(parent)
  const rig=group(parent),body=group(rig),rotor=group(rig)
  const bronze=metal(0xbd8445), band=metal(0xa6a7a5)
  for(let i=0;i<3;i++){
    const leg=group(feet)
    leg.rotation.y=i*2*Math.PI/3+Math.PI/6
    const pole=group(leg,0,-.2,.059)
    pole.rotation.x=-.48
    rounded(pole,wood,0,-.55,0,.071,1.11,.065,.007)
    for(const y of [-.055,-.44,-.89,-1.064]){
      rounded(pole,ink,0,y,0,.081,.065,.075)
      for(const s of [-1,1])bolt(pole,s*.041,y,0,.012)
    }
    rod(leg,ink,0,-1.18,.571,.064,.043,'y',10,.043)
    rod(leg,iron,0,-1.154,.571,.034,.056)
    const strut=rod(leg,bronze,0,-.532,.136,.013,.32,'z',12)
    strut.rotation.x+=.42
    rod(leg,nickel,0,-.593,.26,.019,.1,'x')
  }
  rod(feet,ink,0,-.367,0,.034,.444,'y',32)
  rod(feet,bronze,0,-.463,0,.065,.062,'y',20)
  for(const [y,r,h,m] of [[-.216,.137,.057,ink],[-.182,.135,.02,brass],[-.162,.109,.024,iron]]){
    rod(feet,m,0,y,0,r,h,'y',40)
  }
  rod(fork,bronze,0,-.137,0,.12,.034,'y',40)
  rod(fork,ink,0,-.116,0,.12,.016,'y',40)
  for(const side of [-1,1]){
    rounded(fork,iron,side*.117,-.061,0,.028,.157,.062,.009)
    rod(fork,ink,side*.119,0,0,.042,.04,'x',36)
    rod(fork,brass,side*.14,0,0,.032,.006,'x',32)
    bolt(fork,side*.145,0,0,.013)
  }
  rod(body,iron,0,0,0,.03,.248,'x',24)
  rod(body,bronze,0,0,-.006,.095,.218,'z',48)
  for(const z of [-.107,-.079,.062,.098]){
    rod(body,brass,0,0,z,.099,.012,'z',48)
    rim(body,ink,0,0,z+.007,.095,.0024)
  }
  rod(body,ink,0,0,.11,.08,.019,'z',40)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const x=Math.sin(a),y=Math.cos(a)
    bolt(body,.069*x,.069*y,.122,.0056,'z')
    if(i===3 || i===9)rounded(body,iron,.092*x,0,-.349,.014,.035,.532)
    if(i===3 || i===9)rounded(body,brass,.092*x,0,-.599,.026,.046,.048)
  }
  // A tall removable straight magazine sits in a bronze socket.
  const magazine=stick(rig)
  magazine.root.position.set(0,.103,-.041)
  const spare=stick(parent)
  const rack=group(parent)
  for(const s of [-1,1]){
    rounded(body,bronze,s*.032,.121,-.041,.019,.065,.114)
    for(const z of [-.08,-.005])bolt(body,s*.042,.12,z,.007)
    box(body,brass,0,.122,-.041+s*.052,.064,.057,.012)
    rounded(rack,iron,s*.038,0,0,.014,.078,.132)
  }
  rounded(rack,wood,0,-.045,0,.09,.024,.135)
  rod(rack,ink,0,-.52,0,.018,.96,'y',18)
  rod(rack,iron,0,-.982,0,.095,.038,'y',24)
  batch(rack,false)
  const ring=shape(rig,new T.TorusGeometry(.065,.003,6,36),new T.MeshBasicMaterial({color:0x84ebdc}),0,.157,-.041)
  ring.rotation.x=Math.PI/2
  ring.visible=ring.castShadow=false
  // The left handle, rear sight and the right crank have different silhouettes.
  for(const y of [-.062,.041])rounded(body,ink,-.082,y,.128,.037,.023,.102)
  rod(body,wood,-.082,-.011,.166,.021,.111,'y',24)
  for(const y of [-.063,.043])rod(body,brass,-.082,y,.166,.024,.016,'y',24)
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    const x=.058*Math.cos(a),y=.058*Math.sin(a)
    rod(rotor,ink,x,y,-.365,.014,.56,'z',28)
    for(const z of [-.627,-.324,-.182])rod(rotor,iron,x,y,z,.015,.021,'z',24)
    rod(rotor,0x0d0e0e,x,y,-.646,.009,.003,'z',24)
    rim(rotor,nickel,x,y,-.647,.011,.0017)
    rod(rotor,brass,x*.86,y*.86,-.599,.004,.018,'z',8)
  }
  rod(rotor,iron,0,0,-.365,.014,.56,'z',20)
  for(const z of [-.146,-.346,-.59]){
    rod(rotor,brass,0,0,z,.081,.028,'z',40)
    for(const offset of [-.012,.012])rim(rotor,ink,0,0,z+offset,.081,.003)
    for(let i=0;i<12;i++){
      const seg=group(rotor,0,0,z)
      seg.rotation.z=i*Math.PI/6
      rod(seg,nickel,0,.081,0,.004,.006,'y',8)
    }
  }
  rod(body,ink,.145,0,.057,.02,.113,'x',24)
  const crank=group(rig,.2,0,.057)
  rounded(crank,brass,0,.06,0,.018,.155,.026,.006)
  rod(crank,bronze,0,0,0,.028,.03,'x',32)
  bolt(crank,.017,0,0,.012)
  rod(crank,nickel,0,.13,0,.02,.04,'x',20)
  rod(crank,wood,.062,.13,0,.019,.102,'x',32)
  for(const x of [.018,.11])rod(crank,brass,x,.13,0,.023,.012,'x',24)
  bolt(crank,.117,.13,0,.008)
  const drive=wheel(rig,.169,0,.057,.046,18,'x')
  const cap=wheel(rig,0,0,.135,.05,18,'z')
  const follower=wheel(rig,.069,-.031,.137,.022,9,'z')
  for(const part of [body,feet,fork,rotor,crank])batch(part,false)
  feet.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
  function position(x,z){
    rig.position.set(x,1.2,z)
    rack.position.set(x+.198,1,z+.165)
    feet.position.copy(rig.position)
    fork.position.copy(rig.position)
  }
  function pointAt(target){
    const d=target.clone().sub(rig.position)
    const yaw=Math.atan2(-d.x,-d.z)
    const pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
    fork.rotation.y=yaw
    rig.rotation.set(pitch,yaw,0,'YXZ')
  }
  function turn(a){
    crank.rotation.x=drive.rotation.x=a
    rotor.rotation.z=cap.rotation.z=a
    follower.rotation.z=-2*a
  }
  return {rig,rotor,crank,fork,feet,position,pointAt,turn,magazine,spare,rack,ring}
}
// Carved side profiles make the butt, grip and receiver continuous shapes.
function panel(p,finish,outline,width,edge=.002){
  const drawing=new T.Shape()
  outline.forEach(([z,y],i)=>i?drawing.lineTo(-z,y):drawing.moveTo(-z,y))
  drawing.closePath()
  const geo=new T.ExtrudeGeometry(drawing,{depth:width,bevelThickness:edge,bevelSize:edge,bevelSegments:3})
  geo.translate(0,0,-width/2)
  geo.rotateY(Math.PI/2)
  const uv=geo.attributes.uv,v=geo.attributes.position
  for(let i=0;i<uv.count;i++)uv.setXY(i,v.getY(i)*3,v.getZ(i)*2.6)
  return shape(p,geo,finish,0,0,0)
}
export function rifle(parent){
  const gun=group(parent),body=group(gun)
  const walnut=timber(0xd98754),satin=metal(0xbf873a)
  panel(body,walnut,[[.005,.009],[.092,-.008],[.133,.008],[.32,-.009],[.33,-.111],[.13,-.071],[.056,-.045],[.01,-.043]],.035,.005)
  panel(body,iron,[[.319,-.004],[.328,-.006],[.339,-.113],[.328,-.115]],.043)
  panel(body,satin,[[.025,.018],[-.129,.018],[-.143,.003],[-.14,-.045],[-.074,-.05],[-.036,-.041],[.021,-.043]],.042,.003)
  rounded(body,ink,0,.018,-.045,.032,.011,.111)
  for(const s of [-1,1]){
    rounded(body,brass,s*.023,-.011,-.06,.004,.046,.078,.002)
    for(const z of [.004,-.027,-.091,-.121])bolt(body,s*.025,-.012,z,.0046)
  }
  rounded(body,blue,.026,-.013,-.064,.003,.013,.047)
  rod(body,ink,0,.006,-.421,.013,.582,'z',8,.012)
  rod(body,iron,0,-.018,-.412,.01,.57,'z',24)
  rounded(body,walnut,0,-.017,-.266,.046,.042,.252,.014)
  rounded(body,iron,0,-.011,-.391,.048,.055,.022,.005)
  for(const z of [-.57,-.674])rounded(body,ink,0,-.006,z,.029,.052,.014)
  rod(body,0x0d0e0e,0,.006,-.712,.008,.001,'z',24)
  rounded(body,iron,0,.023,-.679,.004,.013,.021)
  rounded(body,blue,0,.022,-.189,.024,.009,.046)
  for(const s of [-1,1])box(body,iron,s*.008,.029,-.176,.007,.012,.008)
  const lever=group(gun,0,-.039,-.055)
  curved(lever,ink,[[0,0,0],[0,-.035,.026],[0,-.036,.084],[0,-.037,.137],[0,-.009,.143],[0,-.005,.083],[0,-.004,.012],[0,0,0]],.005)
  curved(lever,blue,[[0,-.004,.056],[0,-.021,.053],[0,-.036,.06]],.003)
  bolt(body,.025,-.038,-.055,.006)
  const hammer=group(gun,0,.006,.02)
  rounded(hammer,iron,0,.013,.002,.013,.036,.014)
  rounded(hammer,nickel,0,.027,.014,.016,.006,.03)
  const trigger=group(gun,0,-.039,-.015)
  curved(trigger,ink,[[0,0,0],[0,-.014,-.001],[0,-.023,-.008]],.003)
  const boltSlide=rounded(gun,iron,0,.017,-.052,.024,.014,.09,.003)
  for(const part of [body,hammer,lever,trigger])batch(part,false)
  boltSlide.castShadow=false
  function pose(travel,ready,press){
    lever.rotation.x=travel*1.17
    hammer.rotation.x=Math.max(ready,travel)*.88
    trigger.rotation.x=-press*.56
    boltSlide.position.z=-.052+.059*travel
  }
  return {gun,pose}
}
// The same magazine model appears in the feed and in the spare rack.
// The exposed brass stack falls by one slot with each shot.
function stick(parent){
  const root=group(parent),shell=group(root),rounds=group(root)
  for(const s of [-1,1]){
    for(const k of [-1,1])rounded(shell,brass,s*.016,.113,k*.039,.009,.245,.014)
    rounded(shell,blue,s*.015,.113,.025,.005,.24,.017)
    box(shell,iron,s*.019,.114,-.025,.004,.236,.014)
  }
  for(const y of [0,.222,.237])rounded(shell,bronzeTrim,0,y,0,.047,.012,.097)
  rounded(shell,ink,0,.249,0,.057,.018,.104)
  rounded(shell,wood,0,.268,0,.047,.025,.089)
  for(let i=0;i<12;i++){
    const y=.013+i*.0173
    rod(rounds,brass,0,y,.004,.0076,.071,'z',14)
    rod(rounds,metal(0xaf6b39),0,y,-.035,.006,.017,'z',12,.001)
    rod(rounds,brass,0,y,.045,.008,.004,'z',14)
    rod(rounds,iron,0,y,.047,.003,.001,'z',10)
  }
  batch(shell,false)
  batch(rounds,false)
  // Hide consumed cartridges by reducing the merged buffer's draw range.
  const mesh=rounds.children[0]
  const perSlot=mesh.geometry.attributes.position.count/12
  function count(n){
    if(rounds.children.length===1)mesh.geometry.setDrawRange(0,perSlot*n)
    else rounds.children.forEach((p,i)=>p.visible=i<4*n)
  }
  return {root,count}
}
const bronzeTrim=metal(0xc38d48)
