import * as T from 'three'

// A small, static reflection probe for close objects. The bright sky, dark
// horizon and warm bounce give polished edges a highlight as the hand turns.
// Three filters it once for the different surface roughnesses.
function lightProbe(){
  const w=256,h=128,data=new Uint16Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=2*Math.PI*((i+.5)/w-.5),b=Math.PI*((j+.5)/h-.5)
    const x=Math.sin(a)*Math.cos(b),z=Math.cos(a)*Math.cos(b),y=Math.sin(b)
    const sky=.115+.42*Math.max(0,y)
    const ground=Math.max(0,-y)*.29
    const lobe=(value,width)=>Math.exp(-((value/width)**2))
    const strip=2.8*lobe(y-.34+.2*x,.045)+1.2*lobe(y+.32-.05*z,.05)
    const light=3.1*lobe(x+.34*z+.25,.072)*lobe(y-.44,.32)
    const rim=3.7*lobe(z-.53*x,.08)*lobe(y-.14,.44)
    const horizon=.36+.64*(1-lobe(y+.03,.17))
    const rgb=[
      .82*sky+1.6*ground+strip+light+.86*rim,
      .97*sky+1.1*ground+.88*strip+.96*light+.96*rim,
      1.18*sky+.7*ground+.71*strip+.91*light+rim
    ]
    const k=4*(j*w+i)
    for(let n=0;n<3;n++)data[k+n]=T.DataUtils.toHalfFloat(rgb[n]*horizon)
    data[k+3]=T.DataUtils.toHalfFloat(1)
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  map.mapping=T.EquirectangularReflectionMapping
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
const envMap=lightProbe()
let state=67439
const random=()=>((state=state*16807%2147483647)/2147483647)
function canvas(w,h,draw,linear=false){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  if(!linear)map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}

// Hand-rubbed metal has fine tooling marks and patches of duller oxidation.
// This map varies reflected light instead of painting black scratches on top.
const polish=canvas(512,512,(c,w,h)=>{
  const pixels=c.createImageData(w,h)
  for(let y=0;y<h;y++){
    const streak=(random()-.5)*23
    for(let x=0;x<w;x++){
      const n=4*(x+y*w)
      const value=181+streak+33*(random()-.5)+13*Math.sin(.024*x+Math.sin(.067*y))*Math.cos(.042*y+.058*x)
      for(let k=0;k<3;k++)pixels.data[n+k]=value
      pixels.data[n+3]=255
    }
  }
  c.putImageData(pixels,0,0)
  for(let i=0;i<680;i++){
    const x=random()*w,y=random()*h
    c.strokeStyle=i%4?'#fdf9f9af':'#2d29265c'
    c.lineWidth=.2+random()*.78
    c.beginPath();c.moveTo(x,y);c.lineTo(x+random()**3*109,y+random()**3*16-3);c.stroke()
  }
},true)

// Uneven bluing with brushed, worn patches. Mipmaps filter this pattern
// as it recedes along the rib, keeping it stable in the two eye views.
const wear=canvas(512,512,(c,w,h)=>{
  const tile=c.canvas.ownerDocument.createElement('canvas')
  c.fillStyle='#ced0d1'
  c.fillRect(0,0,w,h)
  for(const size of [8,28,64,200,512]){
    tile.width=tile.height=size
    const ctx=tile.getContext('2d')
    const img=ctx.createImageData(size,size)
    for(let i=0;i<img.data.length;i+=4){
      const tone=random()*118+133
      img.data[i]=tone+random()*11
      img.data[i+1]=tone
      img.data[i+2]=tone+random()*10
      img.data[i+3]=255
    }
    ctx.putImageData(img,0,0)
    c.globalAlpha=size===512?.31:.21
    c.drawImage(tile,0,0,w,h)
  }
  c.globalAlpha=1
  for(let i=0;i<4000;i++){
    const x=random()*w,y=random()*h
    c.strokeStyle=i%3?'#ffffff66':'#34292144'
    c.lineWidth=.2+random()*.72
    c.beginPath();c.moveTo(x,y)
    c.lineTo(x+2+random()**3*65,y+random()**2*5-3);c.stroke()
  }
})
function material(name,colour,roughness,options={}){
  const m=new T.MeshStandardMaterial({color:colour,metalness:.89,roughness,envMap,
    roughnessMap:polish,envMapIntensity:.74,...options})
  m.name='finish-'+name
  return m
}
// Only the tints differ within each finish, so static pieces of the same
// finish can share one draw call without losing their surface properties.
const iron=tint=>material('steel',tint,.36,{map:wear,envMapIntensity:.7})
const trim=tint=>material('trim',tint,.325,{envMapIntensity:.78})
const recess=tint=>material('inset',tint,.62,{metalness:.48})
export const blueSteel=iron(0x515762),tempered=iron(0x8c9196),caseSteel=iron(0x807970)
export const nickel=trim(0xaea99d),bronze=trim(0xc39650)
export const inset=recess(0x292621),deep=recess(0x15191c)

// Draw a narrow engraved ribbon in its own UV space. Its V coordinate runs
// along the curved spine of the grip. The borders follow its taper.
function scrollwork(c,w,h){
  c.fillStyle='#333840';c.fillRect(0,0,w,h)
  c.lineCap=c.lineJoin='round'
  for(let i=0;i<10500;i++){
    c.fillStyle=i%2?'#ffffff10':'#00000012'
    c.fillRect(random()*w,random()*h,.5+random(),random()*20)
  }
  function line(path,width,colour){
    c.strokeStyle=colour;c.lineWidth=width;c.stroke(new Path2D(path))
  }
  function cut(path,width=4){
    line(path,width+5,'#262727')
    line(path,width,'#deb270')
  }
  for(const x of [25,w-25]){
    cut('M'+x+' 0V'+h,4)
    line('M'+(x<100?x+10:x-10)+' 0V'+h,2.4,'#a9a89a')
  }
  for(let k=0;k<4;k++){
    c.save()
    c.translate(k%2?w:0,k*256)
    if(k%2)c.scale(-1,1)
    cut('M128 0 C129 57 196 69 196 139 C196 221 82 226 76 161 C70 105 145 87 154 131 C160 164 113 172 114 142',5)
    cut('M128 256 C128 223 73 215 56 174 Q62 221 106 240',3.3)
    cut('M178 78 Q132 20 85 48 Q142 44 156 85 Q138 59 100 80',3.6)
    line('M95 38 Q115 30 134 49 M174 126 Q172 98 144 92 M168 173 Q147 201 107 181 M81 104 Q89 91 103 88',3,'#ccc6b0')
    c.restore()
  }
}
export const strap=material('inlay',0xffffff,.39,{map:canvas(256,1024,scrollwork)})

// The walnut uses long fibres which bend with the outline of each grip panel.
const walnutMap=canvas(512,1024,(c,w,h)=>{
  const img=c.createImageData(w,h)
  const grain=Array.from({length:2048},()=>random()-.5)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x+19*Math.sin(y*.005+x*.009)+17*Math.cos(y*.003-x*.017)+.12*y
    const g=grain[Math.floor(2*u+300)]+.67*grain[Math.floor(.45*u+100)]
    const curl=Math.sin(u*.084+Math.sin(y*.034+u*.06)*.44)
    const band=Math.sin(u*.17+3.1*curl+.43*Math.cos(.03*y))
    const light=.88+.093*band+.07*curl+.21*g+.15*Math.sin(u*.029)+.12*(random()-.5)
    const k=(y*w+x)*4
    img.data[k]=127*light;img.data[k+1]=66*light**1.5;img.data[k+2]=38*light**1.65;img.data[k+3]=255
  }
  c.putImageData(img,0,0)
})
export const walnut=material('walnut',0xffffff,.59,{metalness:.035,map:walnutMap,envMapIntensity:.34})

// Cast brass has a softer reflection than the highlights on the turned edges.
export const aged=material('cast',0xf3bd72,.455,{map:wear,envMapIntensity:.74,metalness:.8})
export const bright=trim(0xedbc74), umber=trim(0x875b36), gunmetal=iron(0x373e48)
export const oiled=walnut.clone()
oiled.name='finish-oiled'
oiled.color.setHex(0xe4ddca)
oiled.roughness=.49

// Etchings have little depth. A small texture keeps the scrolling lines
// legible at arm's length without adding a separate mesh per stroke.
export function engraving(name,draw){
  const map=canvas(1024,512,(c,w,h)=>{
    c.fillStyle='#d2a361';c.fillRect(0,0,w,h)
    for(let i=0;i<58000;i++){
      c.fillStyle=i%2?'#ffedbd14':'#55341118'
      c.fillRect(random()*w,random()*h,random()*13,.5+random())
    }
    c.lineJoin=c.lineCap='round'
    const stroke=(path,size=4)=>{
      const p=new Path2D(path)
      c.save();c.translate(1,2);c.strokeStyle='#ffdb95';c.lineWidth=size+1;c.stroke(p);c.restore()
      c.strokeStyle='#70462c';c.lineWidth=size;c.stroke(p)
    }
    draw(c,stroke)
  })
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  return material(name,0xffffff,.435,{metalness:.8,map,envMapIntensity:.74})
}
