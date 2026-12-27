import type { Side, Swing } from './physics'

type Point = {x:number, y:number, visibility:number}
export type Frame = {time:number, width:number, height:number, points:Point[]}
type Sample = {x:number, y:number, time:number}
type Address = Sample & {size:number, hip:number}
export type Phase = 'SETUP'|'READY'|'BACKSWING'|'IMPACT'
export type Reading = {phase:Phase, hint:string, swing?:Swing, progress?:number}

const ids = [0,11,12,15,16,23,24,27,28]
const align = '請讓全身入鏡'
const prepare = '雙手併攏，移到球點上方'

export class SwingDetector {
  private phase:Phase = 'SETUP'
  private address?:Address
  private previous?:Sample
  private samples:Sample[] = []
  private sign:number

  constructor(private side: Side) {
    this.sign = side==='right' ? 1 : -1
  }

  reset(hint=align): Reading {
    this.address = this.previous = undefined
    this.samples = []
    this.phase = 'SETUP'
    return {phase:this.phase,hint}
  }

  update({time,width,height,points:p}:Frame): Reading {
    if (this.phase==='IMPACT') return {phase:this.phase,hint:'擊球！'}
    const prev = this.previous
    if (prev && time<=prev.time) return {phase:this.phase,hint:'追蹤中'}
    if (prev && time-prev.time>240) return this.reset()
    if (ids.some(i=>!p[i] || p[i].visibility<.4 || !(p[i].x>=0 && p[i].x<=1 && p[i].y>=0 && p[i].y<=1))) return this.reset()
    const midX = (i:number) => (p[i].x+p[i+1].x)*width/2
    const midY = (i:number) => (p[i].y+p[i+1].y)*height/2
    const feet = midX(27), hip = midY(23)
    const size = (midY(27) - p[0].y*height)*1.12
    if (size<height*.42 || Math.abs(feet-width/2)>width*.23) return this.reset('請站進對位框')
    const hand = {x:midX(15), y:midY(15), time}
    this.previous = hand
    const spread = Math.hypot((p[15].x-p[16].x)*width,(p[15].y-p[16].y)*height)
    if (spread>size*.19) return this.reset(prepare)

    if (this.phase==='SETUP') {
      if (Math.abs(hand.x-feet)>size*.13 || hand.y<hip-size*.045 || hand.y>hip+size*.28 ||
          spread>size*.105) return this.reset(prepare)
      const anchor = this.address
      if (!anchor || Math.hypot(hand.x-anchor.x,hand.y-anchor.y) > size*.028) {
        this.address = {...hand,size,hip:midX(23)-feet}
        return {phase:this.phase,hint:'保持靜止',progress:0}
      }
      if (time-anchor.time<1200) return {phase:this.phase,hint:'保持靜止',progress:(time-anchor.time)/1200}
      this.phase = 'READY'
      this.address = {...hand,size,hip:midX(23)-feet}
      return {phase:this.phase,hint:'已鎖定，可以上桿'}
    }

    const a = this.address!
    if (Math.abs(size-a.size)>.23*a.size) return this.reset()
    const offset = (s:Sample) => this.sign*(s.x-a.x)/a.size
    if (this.phase==='READY') {
      if (time-a.time>12000 || offset(hand)>.15) return this.reset(prepare)
      if (offset(hand)<-.085 && hand.y<hip) {
        this.phase='BACKSWING'
        this.samples=[hand]
      }
      return {phase:this.phase,hint:this.phase==='READY'?'已鎖定，可以上桿':'下桿'}
    }

    if (time-this.samples[0].time>1500) return this.reset('請重新對位')
    this.samples.push(hand)
    if (prev && offset(prev)<0 && offset(hand)>=0) {
      const horizontal = (offset(hand)-offset(prev))*1700/(time-prev.time)
      if (horizontal<1 || Math.abs(hand.y-a.y)>a.size*.19) return this.reset('請重新對位')
      // Use the final backswing turning point, not the speed going up.
      const peak = this.samples.reduce((best,s)=>s.y<best.y?s:best)
      const down = this.samples.slice(this.samples.indexOf(peak))
      let speed=0, low=hand
      for (let i=1;i<down.length;i++) {
        const end=down[i]
        let j=i-1
        while (j>0 && end.time-down[j].time<48) j--
        const start=down[j]
        const mps=Math.hypot(end.x-start.x,end.y-start.y)*1700/a.size/(end.time-start.time)
        speed=Math.max(speed,mps)
        if (Math.abs(offset(end))<.16 && end.y>low.y) low=end
      }
      this.phase='IMPACT'
      this.samples=[]
      return {phase:this.phase,hint:'擊球！',swing:{speed,lowOffset:offset(low),
        hipOffset:this.sign*(midX(23)-feet-a.hip)/a.size,side:this.side}}
    }
    return {phase:this.phase,hint:'下桿'}
  }
}
