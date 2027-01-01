import * as T from 'three'
import {group,shape,box,ball,rod,batch,card,brass} from './art.js'

let seed=173
const random=()=>((seed=seed*16807%2147483647)/2147483647)
const between=(lo,hi)=>lo+(hi-lo)*random()
const dark=0x673624, plank=0xa55d31, tan=0xda9555
function desert(scene) {
  const sky=shape(scene,new T.SphereGeometry(145,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
    void main(){
      vec3 d=normalize(v);
      float y=max(0.,d.y);
      vec3 sky=mix(vec3(1.,.72,.38),vec3(.17,.64,.76),smoothstep(.0,.47,y));
      sky=mix(sky,vec3(.05,.29,.51),smoothstep(.46,1.,y));
      float dist=length(d-normalize(vec3(.46,.29,-1.)));
      sky+=vec3(.55,.28,.05)*exp(-6.*dist);
      gl_FragColor=vec4(mix(sky,vec3(1.,.99,.81),1.-smoothstep(.059,.061,dist)),1.);
    }`
  }),0,0,0)
  sky.castShadow=false
  const far=group(scene)
  for(let i=0;i<34;i++){
    const a=i*2.4, r=between(45,76), x=r*Math.cos(a), z=r*Math.sin(a)
    const y=between(11,26)
    for(let j=0;j<5;j++) ball(far,0xfff1cd,x+j*2,y+between(-.5,.5),z,between(3,8),between(.25,1.05),2)
  }
  function mesa(x,z,w,h,col=0xbd5737) {
    const g=group(far,x,0,z)
    g.scale.set(w,h,w)
    g.rotation.y=between(0,6)
    rod(g,col,0,.17,0,1.35,.37,'y',8,.76)
    rod(g,0xe38349,0,.37,0,.81,.085,'y',8,.69)
    rod(g,col,0,.67,0,.66,.57,'y',8,.48)
    rod(g,0x983f32,0,.943,0,.52,.085,'y',8,.49)
    rod(g,0xe69252,0,1,0,.51,.06,'y',8,.5)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      rod(g,col,.55*Math.sin(a),.42,.55*Math.cos(a),.24,between(.4,1.1),'y',5,.1)
    }
  }
  for(let i=0;i<28;i++) {
    const a=i*.225
    mesa(Math.sin(a)*58,Math.cos(a)*58,between(8,16),between(4,11),0x914742)
  }
  for(const p of [[-21,-25,7,10],[-13,-30,4,9],[-8,-29,2.4,6],[-4,-27,1.3,5],[6,-29,3.8,5],[20,-24,5,8],[23,-20,4,10],[28,-7,7,10],[-30,2,9,7]]) mesa(...p)
  batch(far,false)
}
function cactus(p,x,z,s) {
  const g=group(p,x,0,z)
  g.scale.setScalar(s)
  const c=0x457354
  rod(g,c,0,1.1,0,.155,2.2,'y',8,.14)
  ball(g,c,0,2.2,0,.148,.17,.148,1)
  for(let k of [-1,1]){
    const y=k===1?.79:1.04
    rod(g,c,k*.215,y,0,.098,.45,'x',8)
    ball(g,c,k*.43,y,0,.108)
    rod(g,c,k*.43,y+.305,0,.1,.61,'y',8)
    ball(g,c,k*.43,y+.61,0,.103,.12,.103,1)
  }
}
function saloon(p) {
  const g=group(p,-9.1,0,-14.5)
  g.rotation.y=.5
  box(g,dark,0,1.85,0,5.8,3.7,3)
  for(let i=0;i<17;i++) box(g,i%2?plank:0xb96c39,0,.14+i*.224,1.52,5.95,.208,.11)
  for(const x of [-2.84,-1,1,2.84]){
    box(g,dark,x,1.9,1.62,.16,3.8,.15)
    box(g,dark,x,1.42,2.76,.14,2.86,.14)
  }
  for(const x of [-1.9,1.9]){
    box(g,dark,x,1.5,1.62,1.18,1.39,.14)
    box(g,0x25333a,x,1.5,1.7,.98,1.18,.08)
    box(g,tan,x,1.5,1.78,1.1,.07,.07)
    box(g,tan,x,1.5,1.78,.07,1.25,.07)
  }
  box(g,0x39211d,0,1.34,1.61,1.46,2.52,.08)
  for(const x of [-.34,.34]) for(let i=0;i<8;i++)
    box(g,plank,x,.66+i*.14,1.72,.62,.129,.09)
  for(let i=0;i<3;i++) box(g,plank,0,.04+i*.11,2.8-i*.3,6.45,.12,2.35)
  box(g,dark,0,2.89,2.25,6.5,.18,2.18).rotation.x=.18
  box(g,tan,0,3.93,0,6.36,.18,3.35)
  box(g,dark,0,3.84,1.68,4.87,1.29,.21)
  for(const y of [3.23,4.44]) box(g,tan,0,y,1.8,5,.075,.08)
  return g
}
function windmill(p) {
  const g=group(p,8.3,0,-12.4)
  for(const x of [-1,1]) for(const z of [-1,1]) {
    box(g,dark,x*.53,2.6,z*.53,.13,5.32,.13).rotation.set(-z*.135,0,x*.135)
  }
  for(let i=0;i<5;i++){
    const w=1.77-i*.265
    box(g,plank,0,i+.38,w*.5,w+.08,.11,.11)
    for(const k of [-1,1]) box(g,dark,0,i+.86,w*.5,.065,Math.hypot(w-.1,1),.065).rotation.z=k*Math.atan(w-.1)
  }
  box(g,dark,0,5.15,0,.54,.35,.92)
}
function barrel(p,x,z){
  rod(p,plank,x,.51,z,.397,1.02,'y',12)
  for(const y of [.08,.32,.78,.96]) rod(p,0x443332,x,y,z,.409,.068)
  rod(p,dark,x,1.028,z,.35,.02)
}
export function makeRange(world) {
  world.add(new T.HemisphereLight(0xfff7f0,0xffceb2,2.1))
  const fill=new T.DirectionalLight(0xfff3dd,1.05)
  fill.position.set(-4,6,9)
  world.add(fill)
  const sun=new T.DirectionalLight(0xffe6ba,2.12)
  sun.position.set(9,12,-12)
  sun.target.position.set(0,0,-6)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:48})
  sun.shadow.bias=-.0003
  sun.shadow.normalBias=.018
  world.add(sun,sun.target)
  desert(world)
  const town=group(world)
  box(town,0xe0a065,0,-.125,0,170,.25,170)
  const sign=saloon(town)
  const title=card(world,0,0,0,4.34,1.1)
  title.position.copy(sign.localToWorld(new T.Vector3(0,3.83,1.808)))
  title.rotation.y=sign.rotation.y
  function letter(){
    title.paint((c,w,h)=>{
      c.clearRect(0,0,w,h)
      c.font='180px Rye,serif'
      c.textAlign='center'
      c.fillStyle='#ffe2a0'
      c.fillText('SALOON',w/2,h*.75)
    })
  }
  letter()
  document.fonts.ready.then(letter)
  windmill(town)
  const wheel=group(world,8.3,5.18,-11.45)
  for(let i=0;i<14;i++){
    const blade=group(wheel)
    blade.rotation.z=i*Math.PI/7
    box(blade,dark,0,.8,0,.042,1.59,.05)
    box(blade,i%2?0xa64a31:0xeee2be,0,1.28,0,.354,.82,.055).rotation.y=.38
  }
  rod(wheel,brass,0,0,0,.22,.35,'z')
  batch(wheel,false)
  for(const z of [-8.7,-16.3,-21]){
    for(let i=-8;i<=8;i++){
      const x=i*2.25
      box(town,dark,x,.61,z,.145,between(1.23,1.43),.158).rotation.z=between(-.05,.05)
      for(const y of [.48,.99]) box(town,plank,x+1.12,y,z+.09,2.21,.13,.09).rotation.z=between(-.03,.03)
    }
  }
  for(const [x,z,s] of [[5.38,-6,1.4],[4.9,-6.8,.73],[-5.48,-6.3,1.2],[-3.9,-10,1.12],[4.2,-11,.95],[1.6,-14,.72],[-9,-4,1.3],[8,-4,1.3],[12,6,.83],[-12,4,1.2]]) cactus(town,x,z,s)
  for(const [x,z] of [[-4.9,-5.7],[-5.75,-5.9],[4.88,-7.3],[5.5,-7.6],[3.1,-9],[-4.5,-8]]) barrel(town,x,z)
  for(let i=0;i<350;i++) {
    const x=between(-14,14),z=between(-18,1)
    const size=between(.04,.31)
    ball(town,i%2?0xce844e:0xf2bc76,x,0,z,size*1.7,.009,size,0)
    if(i%4===0){
      const s=size*(Math.abs(x)>4?2:.65)
      ball(town,i%3?0xa4583b:0xc67849,x,.04,z,s,s*.71,s*.86)
    }
    if(i%5===0) for(let j=-2;j<3;j++)
      rod(town,j%2?0xc38d32:0x967238,x+j*.045,.1,z,.047,between(.22,.51),'y',4,.002).rotation.z=-j*.4
  }
  const plates=[]
  for(let i=0;i<5;i++){
    const x=(i-2)*1.79, y=[1.25,1.89,1.47,1.89,1.25][i], z=[-6,-7.25,-6.35,-7.25,-6][i]
    const radius=.49
    box(town,dark,x,y/2,z-.2,.145,y,.18)
    box(town,plank,x,.13,z,.92,.19,.63)
    for(const k of [-1,1]) box(town,plank,x+.165*k,.41,z-.07,.095,.85,.11).rotation.z=.42*k
    const face=group(world,x,y,z)
    rod(face,0x522d23,0,0,-.084,radius+.035,.12,'z',48)
    for(const [j,r] of [1,.94,.77,.59,.4,.23].entries())
      rod(face,[0x382629,0xc43221,0xfff0cc,0xc43221,0xfff0cc,0xc43221][j],0,0,-.018+j*.003,radius*r,.006,'z',48)
    batch(face)
    const marker=group(world,x,y,z+.01)
    const gold=new T.MeshBasicMaterial({color:0xffe154})
    const ring=shape(marker,new T.TorusGeometry(.535,.027,6,64),gold,0,0,0)
    ring.castShadow=false
    const arrow=group(marker,0,.81,0)
    for(let s of [-1,1]){
      box(arrow,0x5a2817,.107*s,0,0,.333,.132,.039).rotation.z=s*.62
      box(arrow,gold,.107*s,.01,.03,.295,.084,.045).rotation.z=s*.62
    }
    for(const piece of arrow.children) piece.castShadow=false
    plates.push({x,y,z,radius,marker,arrow,face})
  }
  batch(town)
  return {plates,wheel}
}
