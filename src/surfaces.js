import * as T from 'three'

// All image maps are local so the range also runs offline.
const loader=new T.TextureLoader()
export function texture(name,colour=true) {
  const t=loader.load('assets/'+name+'.jpg')
  if(colour) t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}

let seed=502
function rand(){return (seed=seed*16807%2147483647)/2147483647}
function paint(size,draw){
  const c=document.createElement('canvas')
  c.width=c.height=size
  draw(c.getContext('2d'),size)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}

// Short, uneven strokes break up the reflection on the worn metal.
const patina=paint(512,(c,n)=>{
  c.fillStyle='#dedbd4'
  c.fillRect(0,0,n,n)
  for(let i=0;i<19000;i++){
    c.fillStyle=i%2?'#ffffff36':'#25231c21'
    c.fillRect(rand()*n,rand()*n,1+rand()*rand()*42,.2+rand()*.9)
  }
  for(let i=0;i<950;i++){
    c.strokeStyle=i%3?'#3a352c3a':'#ffffffa0'
    const x=rand()*n,y=rand()*n
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x+rand()*rand()*48,y+rand()*8-4)
    c.stroke()
  }
})
const woodMap=texture('timber'),woodN=texture('timber-n',false)
const surfaces={
  timber:{map:woodMap,normalMap:woodN,normalScale:new T.Vector2(.45,.45),roughness:.92},
  metal:{map:patina,metalness:.78,roughness:.33,envMapIntensity:1.75},
  painted:{map:patina,roughness:.68,metalness:.23},
  solid:{roughness:.92,flatShading:true}
}
const materials=new Map()
function finish(type,colour){
  const key=type+colour
  if(!materials.has(key)){
    const m=new T.MeshStandardMaterial({color:colour,...surfaces[type]})
    m.name=type
    materials.set(key,m)
  }
  return materials.get(key)
}
export const metal=c=>finish('metal',c)
export const timber=c=>finish('timber',c)
export const painted=c=>finish('painted',c)
export const solid=c=>finish('solid',c)

// A timber box keeps its grain running down the longest side.
let offset=0
export function grain(geometry,w,h,d){
  const uv=geometry.attributes.uv
  offset=(offset+.317)%1
  for(let i=0;i<uv.count;i++){
    const face=Math.floor(i/8)
    const width=face===0?d:w,height=face===1?d:h
    const u=uv.getX(i)*width,v=uv.getY(i)*height
    const sideways=width>height
    uv.setXY(i,offset+(sideways?v:u)*.85,offset+(sideways?u:v)*.45)
  }
}

function scuff(c,n,amount){
  for(let i=0;i<amount;i++){
    const x=rand()*n,y=rand()*n,s=rand()**5
    c.fillStyle=i%3?'#2619105c':'#fff7dd67'
    c.fillRect(x,y,1+3*s,1+2*s)
    if(i%99===0)c.fillRect(x,y,rand()*46,.7)
  }
}
export function targetPaint(){
  const map=paint(768,(c,n)=>{
    c.translate(n/2,n/2)
    for(const [j,r] of [1,.963,.77,.59,.4,.23].entries()){
      c.beginPath()
      c.arc(0,0,r*n/2,0,Math.PI*2)
      c.fillStyle=j===0?'#372f29':j%2?'#b53e27':'#efe2c4'
      c.fill()
    }
    for(let i=0;i<2700;i++){
      const a=rand()*Math.PI*2
      const r=n/2*(i%3?1-rand()**2*.09:rand())
      const s=.5+rand()**4*5
      c.fillStyle=i%4?'#352c24a0':'#b7926799'
      c.fillRect(Math.cos(a)*r,Math.sin(a)*r,s,s*.8)
    }
    c.translate(-n/2,-n/2)
    scuff(c,n,42000)
    const edge=c.createRadialGradient(n/2,n/2,n*.27,n/2,n/2,n*.5)
    edge.addColorStop(0,'#1d110700')
    edge.addColorStop(1,'#1d110744')
    c.fillStyle=edge
    c.fillRect(0,0,n,n)
  })
  return new T.MeshStandardMaterial({map,metalness:.18,roughness:.68})
}
export function canPaint(){
  const map=paint(512,(c,n)=>{
    c.fillStyle='#b03722'
    c.fillRect(0,0,n,n)
    for(const y of [26,35,464,473]){
      c.fillStyle='#e6bf78'
      c.fillRect(0,y,n,5)
    }
    c.fillStyle='#f6e8c1'
    c.fillRect(0,144,n,199)
    c.fillStyle='#472c1b'
    c.textAlign='center'
    c.font='900 89px Georgia, serif'
    for(const x of [128,384]){
      c.fillText('BEANS',x,270,216)
      c.fillStyle='#75482a'
      c.font='bold 30px Georgia, serif'
      c.fillText('PRAIRIE',x,195)
      c.fillText('No. 6',x,312)
      c.fillStyle='#472c1b'
      c.font='900 89px Georgia, serif'
    }
    scuff(c,n,19000)
  })
  return new T.MeshStandardMaterial({map,roughness:.65})
}

// A cut-out of fine leaves and twigs. Three intersecting planes make a bush
// with depth from either eye, with no transparent draw-order sorting.
export function sage(){
  const map=paint(512,(c,n)=>{
    function branch(x,y,angle,length,level){
      const X=x+Math.sin(angle)*length,Y=y-Math.cos(angle)*length
      c.lineWidth=level*1.35+.8
      c.strokeStyle=level>3?'#5c4937':'#847154'
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(X,Y)
      c.stroke()
      if(level>0)for(let s of [-1,1])branch(X,Y,angle+s*(.13+rand()*.65),length*(.6+rand()*.26),level-1)
      if(level<=2)for(let i=0;i<11;i++){
        c.fillStyle=['#a69b6b','#524d2f','#747641','#aca96a','#605b37'][Math.floor(rand()*5)]
        c.beginPath()
        c.ellipse(X+rand()*39-18,Y+rand()*30-16,2+rand()*3,3+rand()*7,angle+rand(),0,Math.PI*2)
        c.fill()
      }
    }
    for(let i=0;i<18;i++)branch(256+rand()*108-54,n,(rand()-.5)*2.65,66+rand()*52,6)
    c.globalCompositeOperation='source-atop'
    const shade=c.createLinearGradient(0,0,0,n)
    shade.addColorStop(0,'#fff0bf66')
    shade.addColorStop(.42,'#fff0bf00')
    shade.addColorStop(1,'#231706af')
    c.fillStyle=shade
    c.fillRect(0,0,n,n)
  })
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:1,alphaTest:.47})
  m.name='sage'
  return m
}
