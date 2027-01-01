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

// The two silhouettes share the same animation API. Points in a profile are
// in the side view, along the prop and up. Rounded sides catch the light in VR.
function relief(root,finish,path,width,bevel=.00065){
  const drawing=new T.Shape()
  drawing.moveTo(-path[0][0],path[0][1])
  for(const [z,y,a,b,c,d] of path.slice(1)){
    if(c!==undefined)drawing.bezierCurveTo(-z,y,-a,b,-c,d)
    else if(a!==undefined)drawing.quadraticCurveTo(-z,y,-a,b)
    else drawing.lineTo(-z,y)
  }
  drawing.closePath()
  const geo=new T.ExtrudeGeometry(drawing,{depth:width,curveSegments:9,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3})
  geo.translate(0,0,-width/2).rotateY(Math.PI/2)
  const {uv,position:v}=geo.attributes
  for(let i=0;i<v.count;i++)uv.setXY(i,v.getY(i)*3+v.getZ(i)*.8,v.getZ(i)*4+v.getX(i))
  return shape(root,geo,finish,0,0,0)
}

// Vary the radius along the drum so the six scallops are visible in silhouette.
function drum(c,finish){
  const pos=[],uv=[],faces=[],n=108
  const rows=[[-.020,0,.0194],[-.019,1,.020],[-.012,1,.020],[.005,1,.020],[.008,.78,.020],[.010,.42,.020],[.011,0,.020],[.0188,0,.020],[.0198,0,.0193]]
  for(const [j,[z,taper,base]] of rows.entries()){
    for(let i=0;i<=n;i++){
      const a=i*2*Math.PI/n
      const u=Math.abs((i%18)-9)/4.3
      const depth=Math.max(0,1-u*u)
      const r=base-.00235*depth*taper
      pos.push(r*Math.sin(a),r*Math.cos(a),z)
      uv.push(i/n,z*7)
      const k=j*(n+1)+i
      if(j && i)faces.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  shape(c,geo,finish,0,0,0)
  for(const end of [-1,1]){
    rod(c,iron,0,0,end*.01955,.0194,.0006,'z',54)
    rim(c,nickel,0,0,end*.0197,.01925,.00027)
  }
  for(let i=0;i<6;i++){
    const sector=group(c)
    sector.rotation.z=i*Math.PI/3
    for(const s of [-1,1]){
      rod(sector,0x151316,0,.013,s*.0199,.00555,.00045,'z',22)
      rim(sector,ink,0,.013,s*.0201,.0055,.00036)
    }
    const notch=group(sector)
    notch.rotation.z=.12
    box(notch,blue,0,.020,.0145,.0031,.00014,.005)
    rod(notch,nickel,.00165,.0201,.0145,.00018,.005,'z',6)
    box(sector,nickel,0,.006,.0203,.0028,.006,.0007)
  }
  bolt(c,0,0,.0207,.004,'z')
}

export function revolver(parent,gated=false){
  const gun=group(parent),fixed=group(gun)
  const steel=metal(gated?0x455362:0x374151)
  const satin=metal(gated?0x8e8072:0x636471)
  const walnut=timber(gated?0xbd7340:0xc57944)
  const hinge=group(gun,0,-.015,-.061),frame=group(hinge,0,.015,.061)
  const barrelEnd=gated?-.244:-.226
  const length=-barrelEnd-.046
  const axis=.013
  rod(frame,steel,0,axis,barrelEnd+length/2,gated?.0081:.0085,length,'z',48,.0097)
  for(const z of [-.055,-.052])rod(frame,satin,0,axis,z,.0101,.001,'z',40)
  rod(frame,0x0e0e10,0,axis,barrelEnd,.00565,.0004,'z',32)
  rim(frame,nickel,0,axis,barrelEnd,.00705,.00066)
  const sight=group(frame,0,gated?.0207:.0278,barrelEnd+.014)
  relief(sight,nickel,[[-.009,0],[-.006,.005,.004,.006,.008,0]],.0019,.00028)
  if(gated){
    // Separate silhouette for the fixed frame and right side ejector housing.
    rod(frame,steel,.006,.002,-.116,.005,.128,'z',24)
    rod(frame,iron,.006,.002,-.181,.0031,.004,'z',24)
    relief(frame,steel,[[-.179,.005],[-.168,.008],[-.049,.009],[-.049,.001],[-.174,.001]],.006).position.x=.005
    ball(frame,satin,.008,-.004,-.175,.006,.002,.005,2)
    relief(frame,satin,[[-.063,.017],[-.055,.024],[-.006,.023],[.002,.019],[-.008,.021],[-.051,.020],[-.051,-.017],[-.059,-.012]],.019)
    rod(frame,iron,0,.0001,-.059,.004,.014,'z',24)
    rod(frame,steel,0,.0001,-.065,.005,.004,'z',24)
    relief(frame,satin,[[-.059,-.01],[-.051,-.022],[-.004,-.021],[.005,-.029],[-.044,-.029],[-.059,-.023]],.019)
  }else{
    relief(frame,steel,[[barrelEnd+.002,.017],[barrelEnd+.002,.028],[-.007,.028],[-.003,.022],[-.046,.021],[-.052,.017]],.01,.0007)
    relief(frame,steel,[[-.137,.006],[-.113,.006,-.12,-.001,-.102,-.001],[-.082,-.001],[-.072,-.001,-.071,-.011,-.068,-.014],[-.052,-.014],[-.047,.015],[-.088,.011]],.014,.0013)
    for(const s of [-1,1]){
      rod(frame,satin,.005*s,.0254,-.131,.0005,.181,'z',8)
      rod(frame,iron,.0048*s,.0278,-.136,.00071,.173,'z',8)
    }
    rod(frame,steel,0,-.015,-.061,.012,.025,'x',36)
    for(const s of [-1,1]){
      rim(frame,satin,s*.0125,-.015,-.061,.0116,.00055,'x')
      bolt(frame,s*.013,-.015,-.061,.0042)
    }
    relief(fixed,steel,[[-.062,-.026],[-.056,-.021],[-.006,-.020],[.002,-.028],[-.047,-.029]],.019)
  }
  const cylinder=group(hinge,0,.015,.034)
  drum(cylinder,gated?steel:satin)
  // Recoil shield, lock plate and sweeping backstrap.
  rod(fixed,satin,0,0,-.005,.0202,.0034,'z',48)
  ball(fixed,steel,0,0,-.003,.020,.020,.010,3)
  const body=gated?
    [[-.006,.015],[.009,.013],[.017,.006,.028,.004],[.044,-.007],[.046,-.016],[.028,-.033],[.012,-.029],[-.006,-.028]]:
    [[-.006,.017],[.007,.017],[.009,.008,.035,.01,.058,-.017],[.043,-.043],[.028,-.025,.009,-.03],[-.006,-.026]]
  relief(fixed,gated?satin:steel,body,.022,.0014)
  const back=gated?
    [[.012,-.023],[.023,-.01],[.044,-.01],[.03,-.034,.062,-.081,.075,-.087],[.076,-.096],[.023,-.096],[.02,-.091],[.028,-.068,.022,-.038,.012,-.035]]:
    [[.012,-.021],[.034,-.003],[.066,-.009,.089,-.070,.095,-.091],[.093,-.095,.043,-.095,.043,-.093],[.05,-.049,.043,-.024,.012,-.03]]
  relief(fixed,gated?brass:satin,back,.020,.0012)
  const gripPath=gated?
    [[.024,-.021],[.035,-.011],[.04,-.011],[.031,-.04,.061,-.082,.072,-.087],[.073,-.093],[.024,-.093],[.032,-.070,.024,-.04,.021,-.035]]:
    [[.041,-.028],[.041,-.016,.055,-.013,.061,-.018],[.078,-.036,.088,-.078,.092,-.09],[.091,-.093,.052,-.093,.046,-.091],[.05,-.063,.05,-.042,.041,-.031]]
  const stock=relief(fixed,walnut,gripPath,.026,.0022)
  const v=stock.geometry.attributes.position
  for(let i=0;i<v.count;i++){
    const amount=Math.sin(Math.PI*T.MathUtils.clamp((-v.getY(i)-.012)/.082,0,1))
    v.setX(i,v.getX(i)*(.88+.21*amount))
  }
  stock.geometry.computeVertexNormals()
  for(const s of [-1,1]){
    const z=gated?.042:.069
    rim(fixed,brass,s*.0162,-.062,z,.0039,.00062,'x')
    bolt(fixed,s*.0165,-.062,z,.003)
    for(const [y,b,r] of [[-.014,.01,.0028],[-.009,gated?.023:.038,.0026],[.009,.001,.0035]])bolt(fixed,s*.0124,y,b,r)
    if(!gated)bolt(frame,s*.0057,.024,-.026,.0026)
    const plate=group(fixed,s*.0127,0,0)
    curved(plate,satin,[[0,-.023,.004],[0,-.022,.023],[0,-.015,gated?.028:.041],[0,-.009,gated?.028:.042]],.00039)
  }
  // An oval guard and curved trigger share the grip frame.
  const guard=gated?brass:satin
  curved(fixed,guard,[[0,-.027,-.031],[0,-.034,-.025],[0,-.044,-.026],[0,-.053,-.02],[0,-.056,-.006],[0,-.054,.006],[0,-.047,.012],[0,-.034,.014],[0,-.028,.021]],.0018).scale.x=2.15
  const trigger=group(gun,0,-.026,.0005)
  relief(trigger,nickel,[[-.006,0],[.005,-.008,.004,-.015,-.002,-.023],[.009,-.016,.007,-.004,.003,0]],.005,.00055)
  const hammer=group(gun,0,.003,.004)
  relief(hammer,satin,[[-.009,-.004],[-.009,.017],[.001,.021],[.01,.019,.012,.021,.022,.031],[.025,.03],[.017,.016,.009,.017,.007,.006],[.006,-.005]],.008,.0009)
  for(let i=0;i<8;i++)rod(hammer,nickel,0,.0225+i*.00137,.013+i*.00136,.0006,.0102,'x',8)
  const gate=group(gun,.012,-.007,-.004)
  ball(gate,satin,.003,.011,0,.0071,.0118,.006,3)
  rod(gate,steel,.003,.001,.004,.0028,.009,'x',20)
  bolt(gate,.008,.001,.004,.002)
  gate.visible=gated
  const port=rod(gun,0x161316,.012,.007,.004,.0056,.006,'z',24)
  port.visible=gated
  const latch=group(gun,0,.01,0)
  latch.visible=!gated
  for(const s of [-1,1]){
    relief(latch,steel,[[-.006,-.005],[-.005,.009],[-.011,.019],[-.004,.022],[.004,.016],[.005,-.003]],.003).position.x=s*.007
    bolt(latch,s*.0095,.001,0,.0036)
  }
  rounded(latch,satin,0,.017,-.007,.019,.004,.006)
  for(const part of [fixed,frame,cylinder,hammer,trigger,gate,latch])batch(part,false)
  gun.traverse(m=>{m.castShadow=false})
  function pose(travel,index,swing,press){
    hammer.rotation.x=travel*.98
    trigger.rotation.x=-press*.39
    cylinder.rotation.z=index*Math.PI/3
    latch.rotation.x=Math.min(1,swing*6)*.57
    gate.rotation.z=-swing*1.6
    hinge.rotation.x=gated?0:-1.24*T.MathUtils.smoothstep(swing,.1,1)
  }
  pose(0,0,0,0)
  return {gun,hammer,cylinder,pose,port,barrelEnd}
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
  // Turned brass trim and a front yoke that joins the two long rails.
  rim(body,bronze,0,0,-.600,.085,.006)
  for(const s of [-1,1]){
    rounded(body,bronze,.09*s,0,-.598,.029,.045,.02)
    bolt(body,.106*s,0,-.598,.0085)
    for(const z of [-.564,-.286,-.138])bolt(body,.1*s,0,z,.0054)
  }
  for(const z of [-.097,-.061,.071,.089])rim(body,brass,0,0,z,.095,.0015)
  rim(body,ink,0,0,.111,.080,.0023)
  for(const y of [.022,.097])rod(crank,bronze,.009,y,0,.005,.006,'x',18)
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
// Fine scroll lines on the brass receiver. These stay attached to the stock.
function scrolls(body,x,z,y,r){
  const line=[]
  for(let i=0;i<32;i++){
    const a=1.38*Math.PI*2*i/31
    const radius=r*(1-i/36)
    line.push([x,y+radius*Math.sin(a),z+radius*Math.cos(a)])
  }
  curved(body,metal(0x93542a),line,.00036)
}
export function rifle(parent){
  const gun=group(parent),body=group(gun)
  const walnut=timber(0xd98754),satin=metal(0xbf873a)
  relief(body,walnut,[[.005,.009],[.076,-.012,.107,-.01,.133,.008],[.31,-.008],[.327,-.006],[.297,-.05,.334,-.109],[.261,-.103,.14,-.066,.054,-.044],[.011,-.042]],.031,.005)
  relief(body,brass,[[.282,-.006],[.327,-.005],[.30,-.059,.341,-.113],[.326,-.11],[.291,-.058,.319,-.011],[.282,-.009]],.039,.001)
  relief(body,satin,[[.068,.001],[.009,.02],[-.129,.018],[-.143,.007],[-.14,-.045],[-.107,-.049,-.067,-.051,-.036,-.041],[.036,-.043],[.027,-.026],[.014,-.012,.068,-.006]],.042,.002)
  rounded(body,ink,0,.018,-.045,.032,.011,.111)
  for(const s of [-1,1]){
    rounded(body,brass,s*.023,-.012,-.064,.004,.048,.083,.002)
    for(const y of [.008,-.032])rod(body,satin,s*.0251,y,-.063,.00059,.072,'z',8)
    for(const y of [-.025,.001]){
      for(let j=0;j<4;j++)scrolls(body,s*.0252,-.091+.018*j,y,.0057)
    }
    for(const z of [.004,-.027,-.091,-.121])bolt(body,s*.025,-.012,z,.0046)
  }
  const port=group(gun,.0255,-.013,-.064)
  rounded(port,ink,0,0,0,.002,.013,.047,.001)
  const gate=group(port,.001,0,-.021)
  rounded(gate,iron,.001,0,.021,.002,.011,.043,.001)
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
  relief(hammer,iron,[[-.007,0],[-.007,.019],[.005,.021,.015,.022,.024,.032],[.03,.029],[.014,.016,.01,.004,.008,-.005]],.013,.0011)
  for(let i=0;i<6;i++)rod(hammer,nickel,0,.024+i*.00145,.014+.002*i,.00065,.014,'x')
  const trigger=group(gun,0,-.039,-.015)
  curved(trigger,ink,[[0,0,0],[0,-.014,-.001],[0,-.023,-.008]],.003)
  const boltSlide=rounded(gun,iron,0,.017,-.052,.024,.014,.09,.003)
  for(const part of [body,hammer,lever,trigger])batch(part,false)
  boltSlide.castShadow=false
  function pose(travel,ready,press,open=0){
    gate.rotation.y=-open*.34
    lever.rotation.x=travel*1.17
    hammer.rotation.x=Math.max(ready,travel)*.88
    trigger.rotation.x=-press*.56
    boltSlide.position.z=-.052+.059*travel
  }
  return {gun,pose,port}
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
