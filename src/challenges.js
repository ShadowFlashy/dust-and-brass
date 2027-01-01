// Only the six-shot Study writes to the research log.
export const games=['Sandbox','Study','Tin Rush','Duel']
export class Challenge{
  constructor(game=0,now=0,random=Math.random){
    this.game=game
    this.random=random
    this.deadline=now+30000
    this.points=this.hits=this.attempts=this.early=0
    this.streak=this.best=0
    this.times=[]
    this.finished=false
    this.phase='lower'
    this.next=0
    this.x=0
  }
  finishBout(reason,now){
    this.last=reason
    this.attempts++
    this.phase='result'
    this.next=now+1550
    this.finished=this.attempts===5
    return reason
  }
  tick(now,lowered){
    if(this.game===2 && now>=this.deadline)this.finished=true
    if(this.game!==3 || this.finished)return
    if(this.phase==='result' && now>=this.next){
      this.phase='lower'
      this.x=(this.random()-.5)*2.65
    }
    if(this.phase==='lower' && lowered){
      this.phase='wait'
      this.next=now+1400+this.random()*1850
    }
    if(this.phase==='wait'){
      if(now>=this.next){
        this.phase='draw'
        this.cue=now
        this.deadline=now+2400-this.attempts*230
        return 'bell'
      }
      if(!lowered){this.early++;return this.finishBout('False start',now)}
    }
    if(this.phase==='draw' && now>=this.deadline)return this.finishBout('Outdrawn',now)
  }
  shot(hit,now){
    if(this.finished)return
    if(this.game===2){
      if(now>=this.deadline){this.finished=true;return}
      this.attempts++
      this.streak=hit?this.streak+1:0
      this.best=Math.max(this.streak,this.best)
      if(hit){
        const bonus=10*Math.min(3,1+Math.floor(this.streak/3))
        this.points+=bonus
        this.hits++
        return this.streak>1?this.streak+' in a row  +'+bonus:'Can  +10'
      }
    }
    if(this.game!==3)return
    if(this.phase!=='draw'){
      if(this.phase==='wait'){this.early++;return this.finishBout('False start',now)}
      return
    }
    if(now>=this.deadline)return this.finishBout('Outdrawn',now)
    const ms=Math.round(now-this.cue)
    if(hit){
      this.times.push(ms)
      this.points+=Math.max(1,Math.round(100-ms/25))
      this.hits++
    }
    return this.finishBout(hit?'Won in '+ms+' ms':'Miss',now)
  }
  status(now,vr=false){
    if(this.game===2)return this.finished?this.hits+' cans  •  '+this.points+' pts':Math.max(0,Math.ceil((this.deadline-now)/1000))+'s  •  Hit the cans'
    if(this.game===3){
      if(this.finished)return this.hits+'/5 won  •  '+(this.times.length?Math.min(...this.times)+' ms best':'Try again')
      const action={lower:vr?'Lower your hand to your hip':'Move your aim to the bottom',wait:'Hold low until the bell',draw:'DRAW!',result:this.last}
      return Math.min(5,this.attempts+(this.phase==='result'?0:1))+'/5  •  '+action[this.phase]
    }
    return ''
  }
}
