import * as T from 'three'
import {rod,group,rounded,shape,batch,box} from './art.js'
import {rifleRound} from './rifle-action.js'
import {turn,ring,screw} from './contours.js'
import {nickel,bronze,tempered,deep,blueSteel,aged,bright,umber,walnut,gunmetal} from './prop-finishes.js'

// A small two-ink print for the inside lid. The grain and rubbed corners are
// baked once. The lettering remains readable when the case is tilted.
function print(){
  const c=document.createElement('canvas')
  c.width=960;c.height=576
  const p=c.getContext('2d')
  let seed=3835
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  const paper=p.createRadialGradient(420,285,30,480,280,560)
  paper.addColorStop(0,'#ffe9b0')
  paper.addColorStop(.8,'#e7bb78')
  paper.addColorStop(1,'#aa703e')
  p.fillStyle=paper;p.fillRect(0,0,960,576)
  const red='#882e1a',dark='#351e17'
  const line=(x,y,X,Y,w=3,ink=dark)=>{
    p.strokeStyle=ink;p.lineWidth=w
    p.beginPath();p.moveTo(x,y);p.lineTo(X,Y);p.stroke()
  }
  for(const [d,w,ink] of [[15,5,red],[26,2,red],[41,2,dark]]){
    p.strokeStyle=ink;p.lineWidth=w
    p.beginPath();p.roundRect(d,d,960-d*2,576-d*2,17);p.stroke()
  }
  function star(x,y,r,ink){
    p.fillStyle=ink;p.beginPath()
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,R=i%2?r*.42:r
      p.lineTo(x+Math.cos(a)*R,y+Math.sin(a)*R)
    }
    p.fill()
  }
  for(const x of [49,911])for(const y of [49,527]){
    p.fillStyle='#edc683';p.beginPath();p.arc(x,y,25,0,7);p.fill()
    star(x,y,24,red)
  }
  p.textAlign='center'
  function words(txt,size,y,ink,width){
    p.fillStyle=ink;p.font='bold '+size+'px Georgia'
    p.fillText(txt,480,y,width)
  }
  words('DUST & BRASS',108,165,red,805)
  for(const y of [185,192,387,394])line(80,y,880,y,3,red)
  // Woodcut-style sunset, distant peaks and a pair of mesas.
  p.save()
  p.beginPath();p.rect(85,201,790,177);p.clip()
  for(let i=0;i<86;i++){
    const a=i/85*Math.PI
    line(480+62*Math.cos(a),326-62*Math.sin(a),480+430*Math.cos(a),326-430*Math.sin(a),2.1,'#ae552a')
  }
  p.fillStyle=red;p.beginPath();p.arc(480,326,52,0,Math.PI*2);p.fill()
  for(let layer=0;layer<3;layer++){
    const back=layer===0
    const path=new Path2D()
    path.moveTo(81,390)
    for(let i=0;i<=790;i+=3){
      const hill=back?16*Math.sin(.041*i)+9*Math.sin(i*.082):10*Math.sin(i*.023+layer)
      const mesa=layer===1?((i>120 && i<228 || i>619 && i<676)?78:0):0
      path.lineTo(85+i,319+18*layer-hill-4*rnd()-mesa)
    }
    path.lineTo(880,390);path.closePath()
    p.fillStyle=['#a05730','#66301c',dark][layer];p.fill(path)
  }
  for(let i=0;i<190;i++){
    const x=86+rnd()*780,y=349+26*rnd()
    line(x,y,x+13*rnd(),y,1.3,'#eac482')
  }
  p.restore()
  words('C A R T R I D G E S',71,472,dark,773)
  words('S I X    •    F I E L D    S E T',34,519,red,578)
  for(const x of [168,792])star(x,506,17,red)
  const pixels=p.getImageData(0,0,960,576)
  for(let i=0;i<pixels.data.length;i+=4){
    const shift=(rnd()-.5)*27
    for(let j=0;j<3;j++)pixels.data[i+j]+=shift
  }
  p.putImageData(pixels,0,0)
  for(let i=0;i<210;i++){
    const x=rnd()*960,y=rnd()*576
    line(x,y,x+rnd()*58,y-4*rnd(),rnd()*2,'#eeb87955')
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const m=new T.MeshStandardMaterial({map,roughness:.92})
  m.name='paper-print'
  return m
}

const crimson=new T.MeshStandardMaterial({color:0x653129,roughness:.95,name:'velvet'})
const copper=new T.MeshStandardMaterial({color:0xd6814c,metalness:.71,roughness:.39,name:'copper-tip'})
const lining=new T.MeshStandardMaterial({color:0x341e19,roughness:.91,name:'leather-lining'})

// Origin at the primer, nose pointing along local -Z.
function round(parent,x,y,z,n=20){
  turn(parent,bright,x,y,z,'z',[[-.026,.0046],[-.0255,.0051],[-.023,.0051],
    [-.004,.0052],[-.003,.0048],[-.002,.0049],[-.0018,.00565],[-.0004,.00565],[0,.00525],[0,0]],n)
  turn(parent,copper,x,y,z,'z',[[-.036,0],[-.0359,.0019],[-.034,.0038],[-.030,.00472],[-.025,.00475]],n)
  rod(parent,umber,x,y,z-.0255,.0052,.00052,'z',n)
  rod(parent,umber,x,y,z+.00013,.00265,.00035,'z',16)
  rod(parent,nickel,x,y,z+.00029,.00208,.00042,'z',16)
}

// The spacing here matches the six recesses on the revolver's cylinder.
export function loaderModel(parent){
  const root=group(parent),handle=group(root),rounds=group(root)
  turn(handle,blueSteel,0,0,0,'z',[[-.006,0],[-.006,.019],[-.005,.0205],
    [-.001,.0208],[.001,.0198],[.004,.0205],[.007,.019],[.008,.014],[.009,.013],[.009,0]],40)
  for(const z of [-.004,.002,.006])ring(handle,z===.002?bright:tempered,0,0,z,z===.006?.0196:.0204,.0005)
  turn(handle,aged,0,0,0,'z',[[.006,.009],[.011,.010],[.015,.008],[.018,.009],
    [.019,.011],[.032,.011],[.034,.009],[.034,0]],32)
  rod(handle,gunmetal,0,0,.026,.0112,.011,'z',32)
  for(let i=0;i<28;i++){
    const a=i*Math.PI/14
    rod(handle,tempered,.0111*Math.sin(a),.0111*Math.cos(a),.026,.00048,.0106,'z',6)
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=Math.sin(a),y=Math.cos(a)
    round(rounds,.013*x,.013*y,-.001)
    rod(handle,deep,.013*x,.013*y,-.006,.00592,.001,'z',20)
    rod(handle,umber,.015*x,.015*y,.0075,.0029,.00065,'z',18)
    screw(handle,.015*x,.015*y,.008,.00195,'z',a,nickel)
  }
  ring(handle,umber,0,0,.034,.0071,.00052)
  screw(handle,0,0,.034,.004,'z',.56,tempered)
  batch(handle,false);batch(rounds,false)
  return {root,rounds}
}

export function ammoCase(world,cylinder){
  const root=group(world),body=group(root),lid=group(root,0,.065,-.064)
  const label=print()
  // Lower half. The shaped centre cup and its post lift with the lid.
  rounded(body,walnut,0,.006,0,.178,.011,.133,.0035)
  rounded(body,umber,0,.013,0,.173,.005,.126)
  rounded(body,walnut,0,.034,0,.175,.041,.13,.004)
  rounded(body,lining,0,.055,0,.164,.007,.12,.003)
  rounded(body,crimson,0,.058,0,.158,.005,.114,.002)
  for(const d of [-1,1]){
    rounded(body,walnut,d*.084,.054,0,.009,.020,.132)
    rounded(body,walnut,0,.054,d*.062,.167,.020,.009)
    rounded(body,bronze,d*.084,.064,0,.006,.0016,.128,.0006)
    rounded(body,bronze,0,.064,d*.062,.166,.0016,.006,.0006)
    rounded(body,aged,d*.072,.035,.065,.010,.051,.003,.001)
    for(const z of [-1,1]){
      rounded(body,aged,d*.087,.035,z*.054,.003,.051,.018,.001)
      for(const y of [.018,.052]){
        screw(body,d*.089,y,z*.054,.00195,'x',.59,bright)
        screw(body,d*.072,y,z*.067,.00195,'z',.41,bright)
      }
    }
    // Hinge knuckles and pins at both ends of the spine.
    rod(body,bronze,d*.058,.065,-.064,.0045,.045,'x',16)
    rod(body,nickel,d*.058,.065,-.064,.0025,.048,'x',12)
    for(const x of [-.011,.011])ring(body,deep,d*.058+x,.065,-.064,.0045,.0004,'x',14)
    // Two rows of spare cartridges stand nose up in lined wells.
    for(let i=0;i<6;i++){
      const z=-.043+i*.0172,x=d*.058
      rod(body,lining,x,.0606,z,.009,.001,'y',18)
      rod(body,bronze,x,.061,z,.0072,.001,'y',16)
      const seat=group(body,x,.052,z)
      seat.rotation.x=Math.PI/2
      round(seat,0,0,0,14)
    }
  }
  rounded(body,aged,0,.039,.066,.037,.036,.004,.002)
  rounded(body,umber,0,.041,.068,.025,.021,.002)
  rod(body,deep,0,.042,.069,.004,.002,'z',16)
  box(body,deep,0,.037,.069,.004,.008,.002)
  rounded(lid,walnut,0,.030,.064,.177,.011,.132,.003)
  for(const d of [-1,1]){
    rounded(lid,walnut,d*.084,.014,.064,.009,.028,.131)
    rounded(lid,walnut,0,.014,.064+d*.061,.166,.028,.009)
    rounded(lid,bronze,d*.084,0,.064,.005,.0015,.127,.0006)
    rounded(lid,bronze,0,0,.064+d*.061,.164,.0015,.005,.0006)
    rounded(lid,aged,d*.072,.035,.064,.010,.002,.129,.001)
    rounded(lid,aged,d*.072,.017,.130,.010,.034,.002,.0008)
    for(const z of [.012,.116])screw(lid,d*.072,.036,z,.002,'y',.65,bright)
  }
  rounded(lid,lining,0,.023,.064,.161,.004,.115)
  rounded(lid,bronze,0,.020,.064,.153,.002,.097)
  shape(lid,new T.PlaneGeometry(.148,.089),label,0,.0188,.064).rotation.x=Math.PI/2
  // Matching label outside the closed case.
  shape(lid,new T.PlaneGeometry(.121,.073),label,0,.03565,.064).rotation.x=-Math.PI/2
  rounded(lid,aged,0,.022,.13,.029,.021,.003)
  rod(lid,bronze,0,.015,.133,.003,.029,'x',16)
  const pedestal=group(root,0,.06,.008)
  rod(body,lining,0,.061,.008,.038,.002,'y',32)
  ring(body,umber,0,.062,.008,.036,.0012,'y')
  rod(pedestal,gunmetal,0,-.013,0,.023,.035,'y',26)
  turn(pedestal,aged,0,0,0,'y',[[0,.022],[.0005,.027],[.003,.028],[.007,.026],[.008,.024],[.008,0]],36)
  rod(pedestal,lining,0,.008,0,.023,.0012,'y',32)
  ring(pedestal,bright,0,.0086,0,.022,.00074,'y')
  const liner=group(pedestal)
  rod(liner,crimson,0,.009,0,.021,.002,'y',32)
  rod(liner,deep,0,.010,0,.0078,.001,'y',24)
  for(const part of [body,lid,pedestal,liner]){
    // Keep the insert separate, as it is only present for single rounds.
    if(part===pedestal)part.remove(liner)
    batch(part,false)
  }
  pedestal.add(liner)
  // Ground the case on the leather even with static shadow maps.
  const sh=new T.MeshBasicMaterial({color:0x140b05,transparent:true,opacity:.37,depthWrite:false})
  const shadow=shape(root,new T.PlaneGeometry(.191,.145),sh,-.001,.0002,.002)
  shadow.rotation.x=-Math.PI/2
  shadow.castShadow=shadow.receiveShadow=false
  const anchor=group(pedestal,0,.041,0)
  anchor.rotation.x=-Math.PI/2
  const loader=loaderModel(world),single=group(world),long=rifleRound(world,true)
  round(single,0,0,0,32);batch(single,false)
  // The brass heads remain in their recesses when the empty tool lifts.
  const heads=group(cylinder)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    const x=.013*Math.sin(a),y=.013*Math.cos(a)
    rod(heads,bright,x,y,.02055,.00535,.0011,'z',22)
    rod(heads,umber,x,y,.02106,.0026,.00035,'z',16)
    rod(heads,nickel,x,y,.02125,.002,.0004,'z',16)
  }
  batch(heads,false)
  root.visible=heads.visible=single.visible=long.visible=loader.root.visible=false
  function pose(progress,one){
    const e=T.MathUtils.smoothstep(progress,0,.9)
    lid.rotation.x=-2.10*e
    pedestal.position.y=.058+.031*T.MathUtils.smoothstep(progress,.38,1)
    anchor.position.y=one?.043:.044
    liner.visible=one
  }
  return {root,anchor,loader,single,long,heads,pose}
}
