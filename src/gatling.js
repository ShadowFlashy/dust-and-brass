import * as T from 'three'
import {group,rod,shape,rounded,batch} from './art.js'
import {turn,ring,strut,boss,sculpt,screw,sweep} from './contours.js'
import {tempered,blueSteel,caseSteel,deep,gunmetal,aged,bright,umber,nickel,oiled,engraving} from './prop-finishes.js'

// A planted three-legged stand. The spreaders share their endpoints with the
// collars on the legs. Only the yoke follows the heading of the player's aim.
function tripod(feet,fork){
  turn(feet,blueSteel,0,0,0,'y',[
    [-.55,0],[-.55,.018],[-.541,.027],[-.525,.027],[-.515,.02],
    [-.276,.023],[-.245,.042],[-.236,.05],[-.205,.05]],24)
  turn(feet,aged,0,0,0,'y',[
    [-.53,.022],[-.526,.038],[-.519,.042],[-.485,.042],[-.479,.038],[-.476,.023]],28)
  turn(feet,aged,0,0,0,'y',[
    [-.255,.025],[-.244,.055],[-.213,.094],[-.21,.107],[-.207,.11],
    [-.191,.11],[-.185,.106],[-.184,.086],[-.17,.085],[-.169,.057]],40)
  for(const [h,r] of [[-.206,.109],[-.187,.106],[-.172,.085],[-.521,.041],[-.485,.041]])
    ring(feet,bright,0,h,0,r,.0019,'y',32)

  for(let i=0;i<3;i++){
    const leg=group(feet)
    leg.rotation.y=i*2*Math.PI/3+Math.PI/6
    const base=-.226,z=.078,tilt=.48
    const pole=group(leg,0,base,z)
    pole.rotation.x=-tilt
    // Cast hinge cheeks on either side of the leg and a through-pin.
    for(const s of [-1,1]){
      sculpt(leg,aged,[[.031,-.202],[.102,-.201],[.108,-.23,.093,-.247,.071,-.247],
        [.049,-.246,.039,-.227]],.012,.003).position.x=s*.036
      boss(leg,s*.046,base,z,.0108)
    }
    rod(leg,blueSteel,0,base,z,.026,.076,'x',22)
    turn(pole,aged,0,0,0,'y',[
      [-1.068,.017],[-1.014,.018],[-.963,.020],[-.54,.026],[-.46,.027],
      [-.139,.033],[-.106,.037],[-.08,.037],[-.048,.030],[-.019,.025],[0,.020]],18)
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,x=Math.sin(a),q=Math.cos(a)
      strut(pole,umber,[x*.019,-.989,q*.019],[x*.033,-.105,q*.033],.0017,.0025,7)
    }
    for(const [y,r] of [[-.091,.037],[-.445,.029],[-1.018,.021]]){
      turn(pole,blueSteel,0,y,0,'y',[
        [-.023,r-.004],[-.021,r+.003],[-.016,r+.004],[.016,r+.004],[.021,r+.003],[.022,r-.004]],20)
      for(const h of [-.017,.017])ring(pole,bright,0,y+h,0,r+.004,.0016,'y',18)
    }
    const linkY=base-.445*Math.cos(tilt),linkZ=z+.445*Math.sin(tilt)
    for(const s of [-1,1]){
      strut(leg,caseSteel,[s*.025,-.501,.012],[s*.032,linkY,linkZ],.008)
      boss(leg,s*.038,linkY,linkZ,.008)
    }
    rod(leg,tempered,0,linkY,linkZ,.014,.078,'x',16)
    rod(leg,tempered,0,-.501,.02,.012,.072,'x',16)
    const footZ=z+1.052*Math.sin(tilt)
    turn(leg,blueSteel,0,-1.2,footZ,'y',[[0,0],[0,.052],[.005,.054],[.013,.051],[.021,.031],[.041,.023],[.042,0]],20)
    rod(leg,aged,0,-1.161,footZ,.023,.055,'x',18)
    for(const s of [-1,1])screw(leg,s*.028,-1.161,footZ,.009)
  }

  turn(fork,gunmetal,0,0,0,'y',[[-.17,.025],[-.169,.083],[-.156,.084],[-.151,.08],[-.148,.069],[-.12,.059],[-.116,0]],36)
  ring(fork,bright,0,-.156,0,.082,.0026,'y')
  for(let j=0;j<20;j++){
    const tick=group(fork)
    tick.rotation.y=j*.314159
    rod(tick,nickel,0,-.162,.084,.00088,j%5?.005:.011,'y',6)
  }
  // The cradle sweeps around the housing so the body can pitch above it.
  for(const s of [-1,1]){
    const cheek=group(fork)
    cheek.rotation.y=s*Math.PI/2
    sculpt(cheek,aged,[[-.024,-.148],[.044,-.146],[.098,-.137,.128,-.081,.131,-.009],
      [.13,.016],[.105,.016],[.098,-.062,.081,-.097,.033,-.107],[-.024,-.113]],.048,.004)
    sweep(fork,bright,[[s*.044,-.126,.028],[s*.092,-.102,.028],[s*.109,-.069,.028],[s*.119,-.017,.028]],.0033)
    rod(fork,gunmetal,s*.118,0,0,.039,.037,'x',30)
    rod(fork,aged,s*.139,0,0,.034,.013,'x',30)
    ring(fork,bright,s*.145,0,0,.03,.002,'x')
    rod(fork,blueSteel,s*.15,0,0,.019,.016,'x',8)
    boss(fork,s*.158,0,0,.011)
  }
}

const maker=engraving('works-plate',(c,cut)=>{
  c.fillStyle='#322e24'
  for(const inset of [15,30,42]){
    c.beginPath();c.ellipse(512,256,512-inset,256-inset,0,0,2*Math.PI)
    c.lineWidth=inset===30?3:7;c.strokeStyle='#654325';c.stroke()
  }
  c.textAlign='center'
  c.font='bold 54px Georgia';c.fillText('FRONTIER',512,133)
  c.font='bold 92px Georgia';c.fillText('DUST & BRASS',512,260)
  c.font='bold 49px Georgia';c.fillText('No.   01874',512,365)
  cut('M280 292 Q518 278 745 292 Q518 303 280 292 M436 393 L588 393')
  for(const s of [-1,1]){
    c.save();c.translate(512,0);c.scale(s,1)
    cut('M165 131 Q303 92 312 153 Q305 180 266 158 Q300 168 292 147 Q286 121 199 141',6)
    cut('M175 342 Q256 368 284 309 Q273 367 219 367',6)
    c.restore()
  }
})
function plaque(p,x,y,z,axis){
  const badge=group(p,x,y,z)
  badge.rotation.y=axis
  const rim=rod(badge,umber,0,0,0,.026,.004,'z',36)
  rim.scale.x=1.98
  const face=shape(badge,new T.CircleGeometry(.025,40),maker,0,0,.0021)
  face.scale.x=2
  for(const s of [-1,1])screw(badge,s*.043,0,.0026,.0023,'z',.57)
}

function housing(body){
  rod(body,gunmetal,0,0,0,.026,.24,'x',22)
  // Two broad, gently tapered cast sections and a rolled edge at the rear.
  turn(body,aged,0,0,0,'z',[
    [-.122,0],[-.122,.079],[-.12,.084],[-.113,.088],[-.104,.088],
    [-.102,.085],[-.098,.084],[-.095,.087],[-.079,.089],[-.013,.09],
    [.008,.091],[.015,.094],[.024,.094],[.029,.091],[.126,.091],
    [.132,.094],[.141,.094],[.147,.091],[.151,.081],[.151,0]],48)
  for(const [z,r] of [[-.115,.087],[-.1,.084],[.012,.092],[.027,.092],[.131,.093],[.144,.092]])
    ring(body,bright,0,0,z,r,.0018,'z',40)
  for(const z of [.031,.127])ring(body,umber,0,0,z,.091,.00125,'z',40)
  // The rear cap, a dark joint and a swinging retaining bar. Closed casting
  // on the back replaces the previous set of free-floating toothed wheels.
  rod(body,gunmetal,0,0,.151,.078,.008,'z',48)
  turn(body,aged,0,0,0,'z',[[.154,.074],[.157,.074],[.161,.069],[.164,.051],[.165,0]],40)
  ring(body,bright,0,0,.159,.071,.0019)
  ring(body,umber,0,0,.164,.053,.0014)
  for(let i=0;i<8;i++){
    const a=2*Math.PI*(i+.5)/8
    screw(body,.062*Math.sin(a),.062*Math.cos(a),.162,.0047,'z',.4+i)
  }
  plaque(body,0,.017,.166,0)
  const latch=group(body,0,-.033,.17)
  latch.rotation.y=Math.PI/2
  sculpt(latch,blueSteel,[[-.073,.008],[-.041,.008],[-.02,.022,.025,.02,.04,.008],[.071,.009],[.074,-.005],[.021,-.015,-.027,-.015,-.073,-.006]],.011,.002)
  for(const s of [-1,1]){
    rod(body,caseSteel,s*.062,-.032,.164,.010,.025,'z',22)
    boss(body,s*.062,-.032,.178,.006,'z')
  }
  turn(body,tempered,0,-.031,0,'z',[[.16,.014],[.178,.014],[.183,.01],[.184,0]],24)
  screw(body,0,-.031,.184,.007,'z')
  // An upright grip with rounded ends, connected by two curved ears.
  for(const y of [-.064,.043]){
    sweep(body,gunmetal,[[-.048,y*.87,.113],[-.071,y,.133],[-.082,y,.151],[-.082,y,.17]],.011,12)
    rod(body,aged,-.082,y,.166,.021,.014,'y',22)
    ring(body,bright,-.082,y,.166,.021,.0015,'y',22)
  }
  turn(body,oiled,-.082,0,.166,'y',[[-.061,.014],[-.052,.018],[-.042,.016],[-.015,.019],[.005,.019],[.025,.016],[.038,.018],[.043,.013]],26)
  // Raised sight, inset scale and adjusting knob on the shoulder.
  const sight=group(body,-.042,.079,.084)
  sight.rotation.z=.44
  rod(sight,umber,0,0,0,.023,.013,'y',24)
  rod(sight,bright,0,.007,0,.018,.013,'y',22)
  for(const s of [-1,1])rod(sight,blueSteel,.009*s,.048,0,.0036,.079,'y',14)
  rod(sight,tempered,0,.086,0,.0035,.024,'x',14)
  rounded(sight,blueSteel,0,.046,0,.031,.013,.013,.003)
  rod(sight,bright,.019,.046,0,.008,.009,'x',16)
  screw(sight,.024,.046,0,.004)
  for(let i=0;i<7;i++)rod(sight,nickel,-.009,.053+i*.004,.0035,.00053,i%3?.003:.006,'x',6)
  // Flared lips around the removable clip, with windows on both sides.
  for(const s of [-1,1]){
    const wall=sculpt(body,aged,[[-.103,.065],[-.096,.125],[-.101,.145],[-.093,.151],
      [.011,.151],[.018,.146],[.012,.13],[.019,.067]],.012,.002)
    wall.position.x=.031*s
    for(const z of [-.085,.002])screw(body,.038*s,.114,z,.006)
    for(const z of [-.096,.014])rod(body,bright,.033*s,.124,z,.004,.046,'y',14)
    rounded(body,bright,.031*s,.151,-.041,.017,.006,.117,.002)
    rounded(body,blueSteel,0,.113,-.041+s*.054,.063,.073,.009,.0025)
  }
  rounded(body,deep,0,.095,-.041,.053,.008,.111,.002)
}

function cluster(body,rotor){
  for(const s of [-1,1]){
    const rail=sculpt(body,blueSteel,[[-.615,.018],[-.559,.013],[-.159,.013],[-.118,.015,-.09,.025],[-.009,.024],
      [.008,.019],[.008,-.019],[-.014,-.023],[-.1,-.024],[-.129,-.014,-.168,-.013],[-.553,-.013],[-.616,-.019]],.012,.002)
    rail.position.x=s*.081
    for(const y of [-.008,.008])rod(body,tempered,s*.088,y,-.365,.001,.439,'z',8)
    for(const z of [-.597,-.123,-.034])boss(body,s*.089,0,z,.0065)
    // The front arch is part of the frame, separate from the spinning drum.
    rod(body,gunmetal,s*.079,0,-.596,.023,.028,'x',22)
    boss(body,s*.094,0,-.596,.009)
  }
  turn(body,caseSteel,0,0,0,'z',[
    [-.61,.069],[-.61,.081],[-.608,.083],[-.59,.083],[-.586,.08],[-.586,.069],[-.61,.069]],42)
  for(const z of [-.607,-.59])ring(body,blueSteel,0,0,z,.082,.002)
  rod(body,blueSteel,0,.083,-.598,.006,.02,'y',14)
  rod(body,bright,0,.094,-.598,.0033,.007,'z',14)
  rod(rotor,gunmetal,0,0,-.369,.014,.528,'z',20)
  for(let i=0;i<10;i++){
    const a=2*Math.PI*i/10,x=.05*Math.sin(a),y=.05*Math.cos(a)
    const b=group(rotor,x,y,0)
    turn(b,blueSteel,0,0,0,'z',[[-.657,.008],[-.656,.011],[-.652,.012],[-.647,.012],
      [-.643,.0105],[-.375,.0118],[-.194,.0126],[-.164,.013],[-.111,.0135]],20)
    rod(b,gunmetal,0,0,-.15,.014,.083,'z',8)
    rod(b,deep,0,0,-.6566,.008,.001,'z',18)
    ring(b,tempered,0,0,-.6569,.0095,.00076,'z',18)
    for(const z of [-.617,-.178])ring(b,caseSteel,0,0,z,.0129,.0013,'z',16)
    rod(b,bright,-.018*Math.sin(a),-.018*Math.cos(a),-.622,.004,.014,'z',8)
  }
  // Slim blued clamps expose more of the dark barrels along their length.
  for(const [z,r,w] of [[-.606,.067,.017],[-.391,.066,.007],[-.173,.068,.011]]){
    turn(rotor,gunmetal,0,0,z,'z',[[-w,0],[-w,r-.003],[-w+.002,r],[w-.002,r],[w,r-.003],[w,0]],40)
    for(const k of [-1,1])ring(rotor,tempered,0,0,z+k*(w-.002),r,.0015)
    for(let i=0;i<10;i++){
      const lug=group(rotor,0,0,z)
      lug.rotation.z=(i+.5)*Math.PI/5
      rod(lug,caseSteel,0,r,0,.0036,.003,'y',6)
    }
  }
  rod(rotor,tempered,0,0,-.627,.018,.02,'z',10)
  screw(rotor,0,0,-.638,.009,'z')
}

function crankHandle(body,crank){
  // The small boss extends from the housing. The crank handle still follows
  // the same circle used by the VR controller and the desktop dial.
  turn(body,aged,0,0,.057,'x',[[.066,.044],[.09,.04],[.104,.035],[.113,.023],[.119,.022],[.119,0]],32)
  rod(body,blueSteel,.146,0,.057,.015,.082,'x',26)
  ring(body,bright,.114,0,.057,.024,.002,'x')
  turn(body,tempered,0,0,.057,'x',[[.138,.014],[.139,.021],[.142,.022],[.169,.022],[.172,.019],[.175,.014]],26)
  const arm=[[.015,-.012],[.035,.013,.002,.033,.005,.073],[.007,.112,.021,.118,.016,.136],
    [.013,.151,-.014,.15,-.016,.134],[-.016,.11,-.006,.095,-.014,.059],[-.019,.034,-.036,.012,-.02,-.014],[-.009,-.023,.008,-.021,.015,-.012]]
  sculpt(crank,caseSteel,arm,.015,.0025)
  for(const x of [-.01,.01])sweep(crank,blueSteel,[[x,.023,-.003],[x,.049,-.003],[x,.085,0],[x,.115,.002]],.0024)
  rod(crank,blueSteel,0,0,0,.026,.043,'x',28)
  ring(crank,bright,.021,0,0,.021,.0021,'x')
  rod(crank,tempered,.025,0,0,.014,.013,'x',8)
  screw(crank,.032,0,0,.009)
  rod(crank,gunmetal,.007,.13,0,.016,.043,'x',24)
  turn(crank,oiled,0,.13,0,'x',[[.018,.012],[.023,.017],[.028,.018],[.035,.016],
    [.045,.016],[.065,.019],[.083,.021],[.096,.021],[.103,.018],[.111,.014]],28)
  for(const x of [.023,.108]){
    rod(crank,aged,x,.13,0,.018,.013,'x',22)
    ring(crank,bright,x,.13,0,.018,.0018,'x',24)
  }
  boss(crank,.115,.13,0,.009)
}

// The same removable magazine is used on the gun and beside the tripod.
// The stack is a single batch of twelve identical groups. Only the visible
// range and the height of the follower change while playing.
function stick(parent){
  const root=group(parent),shell=group(root),rounds=group(root)
  for(const s of [-1,1]){
    for(const z of [-.038,.04]){
      rod(shell,aged,.013*s,.117,z,.004,.237,'y',14)
      rounded(shell,blueSteel,.012*s,.115,z,.004,.238,.019,.0015)
    }
    const edge=sculpt(shell,aged,[[-.045,.003],[-.045,.24],[-.016,.24],
      [-.029,.197,-.03,.168],[-.03,.044],[-.03,.027,-.02,.003]],.003,.0008)
    edge.position.x=s*.016
    rounded(shell,blueSteel,.015*s,.118,.028,.004,.23,.012,.0017)
    for(const y of [.029,.218])for(const z of [-.039,.039])screw(shell,s*.018,y,z,.0037)
    for(let i=0;i<6;i++)rod(shell,nickel,s*.0174,.025+i*.0346,-.039,.0008,i%2?.007:.011,'z',6)
  }
  rounded(shell,gunmetal,0,.118,-.046,.028,.241,.006)
  for(const y of [.002,.228,.24]){
    rounded(shell,aged,0,y,0,.041,.009,.098,.0027)
    for(const z of [-.046,.046])rod(shell,bright,0,y,z,.0048,.04,'x',18)
  }
  // Narrow bent pull at the top leaves daylight under the grip.
  for(const z of [-.035,.035])rod(shell,gunmetal,0,.255,z,.007,.034,'y',16)
  turn(shell,oiled,0,.271,0,'z',[[-.035,.008],[-.03,.011],[-.02,.01],[0,.012],[.023,.01],[.035,.01]],20)
  for(const z of [-.036,.036]){
    rod(shell,aged,0,.271,z,.012,.011,'z',16)
    screw(shell,0,.271,z*1.17,.005,'z')
  }
  for(let i=0;i<12;i++){
    const y=.013+i*.0173
    rod(rounds,bright,0,y,.004,.0076,.071,'z',16)
    rod(rounds,umber,0,y,-.035,.006,.017,'z',12,.001)
    rod(rounds,bright,0,y,.045,.008,.004,'z',16)
    rod(rounds,nickel,0,y,.047,.003,.001,'z',10)
  }
  const follower=group(root)
  rounded(follower,blueSteel,0,0,.001,.02,.012,.082,.003)
  rod(follower,bright,0,0,.006,.005,.041,'x',14)
  for(const part of [shell,rounds,follower])batch(part,false)
  const stack=rounds.children[0]
  function count(n){
    follower.position.y=.011+n*.0173
    if(rounds.children.length===1)stack.geometry.setDrawRange(0,stack.geometry.attributes.position.count/12*n)
    else rounds.children.forEach((p,i)=>p.visible=i<4*n)
  }
  count(12)
  return {root,count}
}

export function gatling(parent){
  const feet=group(parent),fork=group(parent),rig=group(parent)
  const body=group(rig),rotor=group(rig),crank=group(rig,.2,0,.057)
  tripod(feet,fork)
  housing(body)
  cluster(body,rotor)
  crankHandle(body,crank)
  const magazine=stick(rig),spare=stick(parent)
  magazine.root.position.set(0,.103,-.041)
  const rack=group(parent)
  for(const s of [-1,1]){
    rounded(rack,aged,s*.028,0,0,.01,.067,.119,.004)
    for(const z of [-.04,.04])screw(rack,s*.034,0,z,.006)
  }
  rounded(rack,oiled,0,-.041,0,.074,.024,.13,.009)
  turn(rack,blueSteel,0,0,0,'y',[[-1,0],[-1,.092],[-.982,.093],[-.964,.066],[-.953,.026],[-.921,.015],[-.106,.013],[-.073,.022],[-.051,.032],[-.05,0]],22)
  for(const y of [-.915,-.108])rod(rack,aged,0,y,0,.018,.02,'y',18)
  const ring=shape(rig,new T.TorusGeometry(.065,.003,6,36),new T.MeshBasicMaterial({color:0x84ebdc}),0,.157,-.041)
  ring.rotation.x=Math.PI/2
  ring.visible=ring.castShadow=false
  for(const part of [body,feet,fork,rotor,crank,rack])batch(part,false)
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
  function turnCrank(a){
    crank.rotation.x=rotor.rotation.z=a
  }
  return {rig,rotor,crank,fork,feet,position,pointAt,turn:turnCrank,magazine,spare,rack,ring}
}
