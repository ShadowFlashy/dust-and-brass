import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {group,shape,rod,box,ball,batch,relief,rounded} from './art.js'
import {blueSteel,tempered,nickel,caseSteel,bronze,inset,deep,strap,walnut} from './prop-finishes.js'

// The contours and cosmetic details belong to the visual model. Game logic
// still drives only four motions, via pose() at the end of this file.
function profile(parent,mat,path,width,bevel=.00065){
  const piece=relief(parent,mat,path,width,bevel)
  // Smooth the successive slices of a rounded contour, keeping the corners
  // crisp. Work in a larger coordinate space for the normal weld tolerance.
  const geo=piece.geometry.scale(1000,1000,1000)
  toCreasedNormals(geo,.87).scale(.001,.001,.001)
  const {uv,position:p}=geo.attributes
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getZ(i)*9+p.getY(i)*3,p.getY(i)*9+p.getX(i)*8)
  return piece
}
function band(p,m,x,y,z,r,thickness,axis='z',segments=32){
  const ring=shape(p,new T.TorusGeometry(r,thickness,6,segments),m,x,y,z)
  if(axis==='x')ring.rotation.y=Math.PI/2
  return ring
}
function line(parent,m,points,r,n=18){
  const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return shape(parent,new T.TubeGeometry(path,n,r,6),m,0,0,0)
}
function screw(p,x,y,z,r,angle=.4){
  const s=Math.sign(x)
  rod(p,inset,x,y,z,r*1.14,r*.15,'x',22)
  band(p,tempered,x+s*r*.09,y,z,r*1.1,r*.094,'x',22)
  rod(p,nickel,x+s*r*.098,y,z,r*.93,r*.19,'x',24)
  const slot=box(p,deep,x+s*r*.204,y,z,r*.054,r*.21,r*1.58)
  slot.rotation.x=angle
}

// A grid makes continuous normals around a cross section. Duplicate the
// last column on round parts to avoid a texture seam on the visible side.
function surface(p,mat,cols,rows,point,flip=false,closed=false){
  const coords=[],uv=[],faces=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const [x,y,z,u=i/cols,v=j/rows]=point(i/cols,j/rows,i,j)
    coords.push(x,y,z);uv.push(u,v)
    if(i===cols || j===rows)continue
    const a=j*(cols+1)+i,b=a+cols+1
    if(flip)faces.push(a,a+1,b,b,a+1,b+1)
    else faces.push(a,b,a+1,b,b+1,a+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  if(closed){
    const norm=geo.attributes.normal,n=new T.Vector3()
    for(let j=0;j<=rows;j++){
      const a=j*(cols+1),b=a+cols
      n.fromBufferAttribute(norm,a).add(new T.Vector3().fromBufferAttribute(norm,b)).normalize()
      for(const i of [a,b])norm.setXYZ(i,n.x,n.y,n.z)
    }
  }
  return shape(p,geo,mat,0,0,0)
}

function cylinderFinish(p,gated){
  const rows=[[-.020,.0194,0],[-.0196,.01985,.22],[-.0187,.020,.85],[-.0175,.020,1],
    [-.005,.020,1],[.0035,.020,1],[.006,.020,.98],[.008,.020,.80],[.0095,.020,.50],
    [.0105,.020,.16],[.011,.020,0],[.012,.020,0],[.0185,.020,0],[.0194,.01985,0],[.0199,.01938,0]]
  surface(p,gated?blueSteel:tempered,144,rows.length-1,(u,v,i,j)=>{
    const [z,r,t]=rows[j],a=2*Math.PI*u
    const span=Math.abs((i%24)-12)/6.7
    const cut=Math.max(0,1-span**2)**1.22
    const radius=r-.0029*cut*t
    return [radius*Math.sin(a),radius*Math.cos(a),z,u,v*.54]
  },false,true)
  for(const end of [-1,1]){
    rod(p,tempered,0,0,end*.01965,.01938,.00058,'z',56)
    band(p,nickel,0,0,end*.01975,.01926,.00029)
  }
  for(const [z,m,r] of [[.0118,inset,.00025],[.01235,nickel,.00016],[.0179,inset,.00021],[.0185,bronze,.00025]]){
    band(p,m,0,0,z,.01997,r,'z',72)
  }
  for(let i=0;i<6;i++){
    const sector=group(p)
    sector.rotation.z=i*Math.PI/3
    for(const s of [-1,1]){
      rod(sector,deep,0,.013,s*.0200,.0056,.00039,'z',24)
      band(sector,nickel,0,.013,s*.02015,.00553,.00028)
    }
    const notch=group(sector)
    notch.rotation.z=.13
    box(notch,inset,0,.01994,.015,.00375,.00044,.00385)
    box(sector,nickel,0,.006,.02035,.0028,.006,.0007)
  }
  rod(p,blueSteel,0,0,.0206,.004,.001,'z',24)
  band(p,nickel,0,0,.0211,.00325,.00045)
}

// The two wooden cheeks are modelled as a single tapered oval. Their crown
// flows into a narrow, curved steel spine that carries a fine inlaid line.
function stock(p,gated){
  // front edge, back edge, height, half-width of each cross-section
  const rows=gated?[
    [.025,.042,-.015,.009],[.023,.041,-.020,.012],[.021,.042,-.028,.014],
    [.023,.044,-.035,.0145],[.025,.048,-.046,.0153],[.026,.053,-.057,.016],
    [.026,.059,-.069,.0164],[.025,.066,-.080,.0167],[.023,.074,-.089,.0169],
    [.024,.075,-.093,.016],[.025,.073,-.095,.013],[.048,.052,-.0955,.002]]:
    [[.042,.057,-.014,.009],[.038,.060,-.017,.012],[.037,.065,-.022,.013],
    [.041,.071,-.030,.014],[.045,.077,-.040,.0154],[.047,.082,-.051,.0166],
    [.048,.0865,-.062,.0177],[.047,.0905,-.074,.018],[.044,.094,-.087,.0185],
    [.044,.094,-.091,.018],[.045,.093,-.094,.016],[.065,.070,-.095,.002]]
  const soft=x=>Math.sign(x)*Math.abs(x)**.72
  const shapePath=new T.CatmullRomCurve3(rows.map(([f,b,y])=>new T.Vector3(f,b,y)))
  const widths=new T.CatmullRomCurve3(rows.map(([,,,w],i)=>new T.Vector3(i,w,0)))
  surface(p,walnut,40,44,(u,v)=>{
    const {x:front,y:back,z:y}=shapePath.getPoint(v)
    const a=2*Math.PI*u
    const z=(front+back+(back-front)*soft(Math.cos(a)))/2
    const x=widths.getPoint(v).y*soft(Math.sin(a))
    return [x,y,z,(z-front)/(back-front)*.92+.04,-y*10.15]
  },false,true)
  const route=gated?[[.010,.009],[.019,.006],[.031,.001],[.040,-.007],[.044,-.021],[.047,-.036],[.053,-.052],[.062,-.069],[.070,-.081],[.076,-.09],[.074,-.094]]:
    [[.010,.009],[.019,.006],[.035,.001],[.048,-.005],[.061,-.016],[.072,-.029],[.081,-.047],[.088,-.064],[.093,-.081],[.095,-.09],[.094,-.093]]
  const track=new T.CatmullRomCurve3(route.map(([z,y])=>new T.Vector3(0,y,z)))
  function point(u,v,drop=0){
    const t=track.getTangentAt(v),pt=track.getPointAt(v)
    const h=.0029*(1-u*u)-drop
    const w=.0107-.0042*T.MathUtils.smoothstep(v,.19,.56)
    return [w*u,pt.y+t.z*h,pt.z-t.y*h]
  }
  surface(p,strap,16,56,(u,v)=>[...point(2*u-1,v),u,v])
  for(const s of [-1,1]){
    surface(p,blueSteel,5,48,(u,v)=>point(s*(1+.07*Math.sin(u*Math.PI)),v,u*.0055),s<0)
    const path=Array.from({length:29},(_,i)=>point(s,i/28))
    line(p,nickel,path,.00044,48)
  }
  // Slim rounded heel and a visible front strap.
  const [a,b]=gated?[.024,.075]:[.044,.094]
  ball(p,gated?bronze:tempered,0,-.0948,(a+b)*.5,.0157,.00165,(b-a)*.49,3)
  line(p,gated?bronze:tempered,rows.slice(2,-1).map(([z,,y])=>[0,y,z]),.0015,28).scale.x=4.5
  for(const s of [-1,1]){
    const x=s*(gated?.0161:.01755),z=gated?.042:.067
    band(p,bronze,x,-.062,z,.0043,.00072,'x')
    screw(p,x+s*.00045,-.062,z,.00295,-.85)
  }
}

function barrel(frame,gated,end){
  const length=-end-.046
  rod(frame,blueSteel,0,.013,end+length/2,gated?.0081:.0085,length,'z',48,.0097)
  for(const z of [-.055,-.052])rod(frame,tempered,0,.013,z,.0101,.001,'z',40)
  rod(frame,deep,0,.013,end,.00565,.0004,'z',36)
  band(frame,nickel,0,.013,end,.00705,.00066)
  for(const [d,m] of [[.003,bronze],[.0042,inset],[.005,tempered]])band(frame,m,0,.013,end+d,gated?.0081:.0085,.00025)
  const sight=group(frame,0,gated?.0207:.0278,end+.014)
  profile(sight,nickel,[[-.009,0],[-.006,.005,.004,.006,.008,0]],.0019,.00028)
  ball(sight,bronze,0,.0036,.003,.00125,.0013,.00195,2)
  if(gated){
    rod(frame,blueSteel,.006,.002,-.116,.005,.128,'z',24)
    rod(frame,tempered,.006,.002,-.181,.0031,.004,'z',24)
    profile(frame,blueSteel,[[-.179,.005],[-.168,.008],[-.049,.009],[-.049,.001],[-.174,.001]],.006).position.x=.005
    ball(frame,tempered,.008,-.004,-.175,.006,.002,.005,2)
    profile(frame,caseSteel,[[-.063,.017],[-.055,.024],[-.006,.023],[.002,.019],[-.008,.021],[-.051,.020],[-.051,-.017],[-.059,-.012]],.019)
    rod(frame,tempered,0,0,-.059,.004,.014,'z',24)
    rod(frame,blueSteel,0,0,-.065,.005,.004,'z',24)
    profile(frame,caseSteel,[[-.059,-.01],[-.051,-.022],[-.004,-.021],[.005,-.029],[-.044,-.029],[-.059,-.023]],.019)
    for(const s of [-1,1])rod(frame,tempered,s*.0077,.0236,-.031,.001,.04,'z',12)
    return
  }
  profile(frame,blueSteel,[[end+.002,.017],[end+.002,.026],[-.019,.026],[-.007,.027],[-.003,.022],[-.046,.021],[-.052,.017]],.009,.0011)
  profile(frame,blueSteel,[[-.137,.006],[-.113,.006,-.12,-.001,-.102,-.001],[-.082,-.001],[-.072,-.001,-.071,-.011,-.068,-.014],[-.052,-.014],[-.047,.015],[-.088,.011]],.014,.0013)
  // Recessed rib, narrowing toward the front blade, with burnished shoulders.
  for(const s of [-1,1]){
    line(frame,tempered,[[s*.00385,.0267,end+.003],[s*.004,.0268,-.091],[s*.0062,.0274,-.052],[s*.0066,.0274,-.014]],.00112)
    line(frame,bronze,[[s*.0038,.02784,end+.009],[s*.004,.0279,-.091],[s*.0062,.0285,-.052],[s*.0066,.0285,-.018]],.00018)
    line(frame,tempered,[[s*.0054,.0235,end+.005],[s*.0054,.0235,-.084],[s*.009,.0229,-.052],[s*.0094,.0229,-.01]],.00052)
  }
  rounded(frame,inset,0,.02712,-.114,.0039,.00038,.176,.00015)
  rounded(frame,blueSteel,0,.02455,-.03,.0186,.0065,.047,.0014)
  rod(frame,blueSteel,0,-.015,-.061,.012,.025,'x',36)
  for(const s of [-1,1]){
    band(frame,tempered,s*.0125,-.015,-.061,.0116,.00055,'x')
    band(frame,bronze,s*.01265,-.015,-.061,.0098,.00031,'x')
    screw(frame,s*.013,-.015,-.061,.0042,-.63)
    screw(frame,s*.0095,.024,-.024,.0021,.6)
  }
}

function lockplate(fixed,gated){
  const finish=gated?caseSteel:blueSteel
  // The domed shield behind the drum has a narrow raised rim.
  rod(fixed,tempered,0,0,-.0056,.0202,.0027,'z',48)
  band(fixed,nickel,0,0,-.00455,.01995,.00043,'z',54)
  ball(fixed,finish,0,0,-.0048,.020,.020,.0118,5)
  const body=gated?
    [[-.006,.015],[.009,.013],[.017,.003,.024,-.001],[.036,-.009],[.039,-.015],[.026,-.031],[.012,-.029],[-.006,-.028]]:
    [[-.006,.016],[.006,.014],[.014,.002,.034,.004,.056,-.017],[.042,-.032],[.033,-.027,.023,-.026,.009,-.03],[-.006,-.026]]
  profile(fixed,finish,body,.020,.00195)
  // A shaped saddle joins the sides of the frame to the crown of the grip.
  for(const s of [-1,1]){
    const side=group(fixed,s*.0106,0,0)
    const z=gated?.024:.036
    const cheek=profile(side,finish,[[-.001,.008],[.01,.006],[z+.004,-.003,z+.009,-.014],[z-.004,-.025,.013,-.027],[.002,-.025],[-.003,-.012]],.002,.00065)
    cheek.position.x=s*.00028
    const trim=group(side,s*.00198,0,0)
    line(trim,tempered,[[0,-.024,.004],[0,-.024,.016],[0,-.021,z-.002],[0,-.015,z+.003],[0,-.008,z+.001]],.00038)
    screw(fixed,s*.01295,-.014,.009,.00285,-.37)
    screw(fixed,s*.01286,-.010,z-.001,.00255,.8)
    // Fine fan engraving between the two pins.
    const ornament=group(trim,0,-.013,(z+.009)*.5)
    ornament.scale.z=gated?.61:1
    // A small chased star echoes the badge on the range.
    const star=[]
    for(let j=0;j<=10;j++){
      const a=j*Math.PI/5,r=j%2?.0023:.0051
      star.push([0,r*Math.cos(a),r*Math.sin(a)])
    }
    line(ornament,bronze,star,.00023,30)
    band(ornament,tempered,0,0,0,.006,.00019,'x')
  }
  if(!gated)profile(fixed,blueSteel,[[-.062,-.026],[-.056,-.021],[-.006,-.020],[.002,-.028],[-.047,-.029]],.019)
  stock(fixed,gated)
  // The guard is a flattened, continuously curved loop.
  line(fixed,gated?bronze:tempered,[[0,-.027,-.031],[0,-.033,-.026],[0,-.044,-.026],[0,-.053,-.02],[0,-.056,-.006],[0,-.054,.006],[0,-.047,.012],[0,-.034,.014],[0,-.028,.021]],.0017,40).scale.x=2.35
}

function action(gun,fixed,gated){
  const trigger=group(gun,0,-.026,.0005)
  profile(trigger,nickel,[[-.006,0],[.005,-.008,.004,-.015,-.002,-.023],[.009,-.016,.007,-.004,.003,0]],.005,.00055)
  const hammer=group(gun,0,.004,.003)
  // A waisted spur with a separate cross-cut, oval thumb pad.
  profile(hammer,caseSteel,[[-.008,-.006],[-.008,.014],[-.006,.018],[-.001,.018],
    [.006,.018,.010,.025,.015,.031],[.021,.032],[.020,.027],[.011,.020,.007,.015,.007,.003],[.005,-.006]],.006,.00105)
  const pad=group(hammer,0,.030,.017)
  pad.rotation.x=-.69
  rounded(pad,tempered,0,0,0,.0135,.0052,.018,.0023)
  rounded(pad,inset,0,.002,0,.0116,.00125,.0156,.00062)
  for(const s of [-1,1])rod(pad,nickel,.0053*s,.0023,0,.00036,.013,'z',8)
  for(let i=-5;i<=5;i++){
    const len=.0103-.00007*i*i
    rod(pad,nickel,0,.00268,.00128*i,.00034,len,'x',8)
  }
  for(const s of [-1,1]){
    line(hammer,nickel,[[s*.00396,.003,.004],[s*.00396,.015,.003],[s*.00396,.020,.009],[s*.00396,.028,.016]],.00027)
    profile(fixed,blueSteel,[[-.004,-.003],[-.005,.017],[.003,.019],[.01,.014,.017,.007],[.011,-.006]],.006,.00098).position.x=s*.0083
    screw(fixed,s*.0127,.010,.0059,.0032,s*.86)
  }
  const slot=rounded(fixed,deep,0,.011,.009,.009,.002,.019,.00065)
  slot.rotation.x=.45
  for(const s of [-1,1]){
    line(fixed,tempered,[[s*.0052,.015,.001],[s*.0052,.014,.009],[s*.0058,.011,.015],[s*.0078,.0087,.018]],.00074)
  }
  const gate=group(gun,.012,-.007,-.004)
  ball(gate,caseSteel,.003,.011,0,.0071,.0118,.006,4)
  rod(gate,blueSteel,.003,.001,.004,.0028,.009,'x',20)
  screw(gate,.008,.001,.004,.002,.57)
  gate.visible=gated
  const port=rod(gun,deep,.012,.007,.004,.0056,.006,'z',24)
  port.visible=gated
  const latch=group(gun,0,.010,0)
  latch.visible=!gated
  for(const s of [-1,1]){
    profile(latch,blueSteel,[[-.006,-.005],[-.005,.009],[-.011,.019],[-.004,.022],[.004,.016],[.005,-.003]],.0036,.00089).position.x=s*.0081
    screw(latch,s*.0109,.001,0,.0031,.73)
    rounded(latch,tempered,s*.0061,.019,-.006,.007,.004,.006,.00094)
    rod(latch,nickel,s*.0058,.021,-.006,.00041,.0042,'x',8)
    line(latch,tempered,[[s*.01035,.002,.0039],[s*.01038,.011,.0039],[s*.01042,.016,.0024],[s*.01055,.020,-.0029]],.00039,12)
  }
  rounded(latch,blueSteel,0,.0165,-.006,.019,.0031,.0065)
  return {hammer,gate,port,latch,trigger}
}

export function revolver(parent,gated=false){
  const gun=group(parent),fixed=group(gun)
  const hinge=group(gun,0,-.015,-.061),frame=group(hinge,0,.015,.061)
  const barrelEnd=gated?-.244:-.226
  const cylinder=group(hinge,0,.015,.034)
  barrel(frame,gated,barrelEnd)
  cylinderFinish(cylinder,gated)
  lockplate(fixed,gated)
  const {hammer,gate,port,latch,trigger}=action(gun,fixed,gated)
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
