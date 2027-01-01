// All game rules are independent of Three.js, the headset and the clock.
export const order = [2, 0, 3, 1, 4, 2]
export const names = ['Revolver', 'Quick shot', 'Gatling', 'Lever rifle','Gate revolver','Double action']
export const lockTravel = .72
export const step = Math.PI / 5  // ten shots per revolution

export class Round {
  constructor(mode=0,free=false) {
    this.free=free
    this.open=false
    this.spent=false
    this.ammo=12
    this.magazine=true
    this.releasing=false
    this.mode = mode
    this.shots = []
    this.score = this.hits = this.errors = 0
    this.hammer = this.turn = this.angle = 0
    this.latched = this.cocked = false
    this.start = this.finish = null
    this.previous = null
  }
  get done() { return !this.free && this.shots.length === order.length }
  get needsStick(){ return this.mode===2 && this.free && (this.releasing || !this.magazine || this.ammo===0) }
  changeStick(){
    if(!this.free || this.mode!==2 || this.ammo===12)return false
    this.releasing=false
    this.magazine=!this.magazine
    this.ammo=this.magazine?12:0
    this.previous=null
    return true
  }
  get manual() {return this.free && this.mode!==2}
  get single() {return this.mode===3 || this.mode===4}
  beginReload(){
    if(this.mode!==2)return this.openCylinder()
    if(!this.free || this.needsStick || this.ammo===12)return false
    this.previous=null
    this.releasing=true
    return true
  }
  get empty() {return this.manual && this.shots.length===6}
  openCylinder(){
    if(!this.manual || this.open || !this.shots.length) return false
    if(this.mode!==3)this.cocked=false
    this.hammer=0
    this.open=true
    return true
  }
  load(){
    if(!this.open) return false
    if(this.single)this.shots.pop()
    else this.shots=[]
    this.open=this.shots.length>0
    return true
  }
  // A top-up changes the reserve. The spent shell stays in the rifle
  // until the lever has pulled it free, even across a reload.
  extract(travel){
    if(this.mode!==3 || this.open || !this.spent || travel<.81)return false
    this.spent=false
    return true
  }
  get target() { return order[this.shots.length] }
  // Match the study measure even if the player pauses after cocking.
  shotSpan(now) {
    if(!this.shots.length)return 0
    return (this.shots[5]?.ms ?? Math.round(this.elapsed(now)))-this.shots[0].ms
  }
  elapsed(now) { return this.start === null ? 0 : (this.finish ?? now) - this.start }

  // Pulling part way moves the model. A full pull locks it back.
  // Lift the Index thumb or return a non-Index stick to centre to rearm.
  thumb(amount,now) {
    if(this.done || this.empty || this.open || (this.mode!==0 && this.mode!==4 && this.mode!==5)) return false
    if(amount < .2) this.latched = false
    if(this.cocked || this.latched) return false
    this.hammer = Math.min(1,Math.max(0,amount)/lockTravel)
    if(this.hammer < 1) return false
    this.start ??= now
    this.cocked = this.latched = true
    return true
  }

  // An edge (one press) comes from the input adapter. Radius 1 is the rim.
  pull(radius,now) {
    if(this.done || this.empty || this.open || this.needsStick) return
    this.start ??= now
    if((this.mode===0 || this.mode===3 || this.mode===4 || this.mode===5) && !this.cocked) {
      this.errors++
      return 'dry'
    }
    this.cocked = false
    this.hammer = 0
    if(this.mode===3)this.spent=true
    if(this.free && this.mode===2)this.ammo--
    const points = radius <= .23 ? 15 : radius <= 1 ? 10 : 0
    if(points) this.hits++
    this.score += points
    this.shots.push({plate:this.target+1, ms:Math.round(now-this.start), points})
    if(this.free && !this.manual && this.shots.length===6) this.shots=[]
    if(this.done) this.finish = now
    return points
  }

  // Use signed increments. Reversing must undo progress, so wiggling
  // near a single point cannot produce repeated shots.
  crank(angle,now,fire) {
    if(this.done || this.mode !== 2 || this.needsStick) return
    if(angle === null || this.previous === null) {
      this.previous = angle
      return
    }
    const change = angle - this.previous
    this.previous = angle
    const delta = Math.atan2(Math.sin(change),Math.cos(change))
    if(Math.abs(delta)>Math.PI/2) return  // tracking jumped
    this.turn += delta
    this.angle += delta
    if(Math.abs(this.turn)>.08) this.start ??= now
    while(Math.abs(this.turn) >= step-1e-8 && !this.done && !this.needsStick) {
      this.turn -= Math.sign(this.turn)*step
      fire()
    }
  }
}

export function radiusOnPlate(origin,direction,plate) {
  // Intersect the aiming ray with the flat face at z = plate.z.
  if(direction.z >= -1e-6) return Infinity
  const t = (plate.z-origin.z)/direction.z
  if(t<0) return Infinity
  const x = origin.x + direction.x*t - plate.x
  const y = origin.y + direction.y*t - plate.y
  return Math.hypot(x,y)/plate.radius
}
