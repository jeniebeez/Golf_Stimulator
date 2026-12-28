import type { Side, Swing } from './physics'

type Point = { x:number, y:number, visibility:number }
export type Frame = {
  time:number, width:number, height:number, points:Point[]
  visibleWidth?:number
  preview?:{width:number,height:number}
}
type Sample = { x:number, y:number, time:number }
type Guide = {width:number,height:number,x:number,y:number,ballX:number,ballY:number}
type Address = Sample & { size:number, hip:number, feet:number, waist:number, guide:Guide }
export type Phase = 'SETUP'|'READY'|'BACKSWING'|'IMPACT'
export type Reading = { phase:Phase, hint:string, swing?:Swing, progress?:number, guide?:Guide }

const align = '全身入鏡'
const prepare = '雙手握桿'
const maxLoss = 450

// Project the oriented camera image into the same centered, mirrored crop as the video.
function clubGuide(frame:Frame,side:Side,feet:{x:number,y:number},size:number,grip?:{x:number,y:number}):Guide {
  const {width,height}=frame.preview??frame
  const fit=height>width?Math.max:Math.min
  const scale=fit(width/frame.width,height/frame.height)
  const sign=side==='right'?1:-1
  const length=size*scale
  const px=(x:number)=>width/2+(frame.width/2-x)*scale
  const py=(y:number)=>height/2+(y-frame.height/2)*scale
  const inside=(x:number)=>Math.min(width-18,Math.max(18,x))
  const ballX=inside(px(feet.x)+sign*.34*length)
  const ballY=Math.min(height-18,py(feet.y)+.025*length)
  const x=grip?px(grip.x):px(feet.x)+sign*.14*length
  const y=grip?py(grip.y):py(feet.y)-.34*length
  return {width,height,x:inside(x),y,ballX,ballY}
}

function visible(p?:Point):p is Point {
  return !!p && p.visibility>=.35 && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1
}

// The far side of a golfer in profile is often hidden behind the near side.
function pair(points:Point[], id:number, width:number, height:number) {
  const a=points[id], b=points[id+1]
  if (visible(a) && visible(b)) {
    return {
      x:(a.x+b.x)*width/2,
      y:(a.y+b.y)*height/2,
      spread:Math.hypot((a.x-b.x)*width,(a.y-b.y)*height)
    }
  }
  const one=visible(a)?a:b
  if (visible(one)) return {x:one.x*width,y:one.y*height,spread:0}
}

export class SwingDetector {
  private phase:Phase = 'SETUP'
  private address?:Address
  private previous?:Sample
  private samples:Sample[] = []
  private lastBodyTime=0
  private raisedAt=0
  private descentAt=0

  constructor(private side:Side) {}

  reset(hint=align):Reading {
    this.address=this.previous=undefined
    this.samples=[]
    this.lastBodyTime=this.raisedAt=this.descentAt=0
    this.phase='SETUP'
    return {phase:this.phase,hint}
  }

  private cue():Reading {
    const hint=this.phase==='READY'?'請上桿':'向下揮桿'
    return {phase:this.phase,hint,guide:this.phase==='READY'?this.address?.guide:undefined}
  }

  update(frame:Frame):Reading {
    const {time,width,height,points,visibleWidth=width}=frame
    if (this.phase==='IMPACT') return {phase:'IMPACT',hint:'擊球！'}
    const prev=this.previous
    if (prev && time<=prev.time) {
      return this.phase==='SETUP'?{phase:'SETUP',hint:'保持不動'}:this.cue()
    }

    const wrists=pair(points,15,width,height)
    const hips=pair(points,23,width,height)
    const ankles=pair(points,27,width,height)
    const gap=prev ? time-prev.time : 0
    const bodyTracked=hips && ankles && time-this.lastBodyTime<=maxLoss && this.address &&
      Math.abs(ankles.x-this.address.feet)<this.address.size*.12
    if (gap>maxLoss && (!bodyTracked || this.phase==='SETUP' || gap>2500))
      return this.reset('重新對位')
    if (hips && ankles) this.lastBodyTime=time
    if (this.phase==='SETUP') {
      const head=points[0]
      if (!visible(head) || !ankles || !hips || !pair(points,11,width,height)) return this.reset()
      const size=(ankles.y-head.y)*1.12
      if (size<height*.42 || Math.abs(ankles.x-width/2)>.4*visibleWidth) return this.reset('站進框內')
      const target=(hint:string)=>({...this.reset(hint),guide:clubGuide(frame,this.side,ankles,size)})
      if (!wrists || wrists.spread>.135*size) return target(prepare)
      if (wrists.y<hips.y-.055*size || wrists.y>hips.y+.30*size ||
          Math.abs(wrists.x-ankles.x)>.28*size) return target('放低雙手')

      const hand={time,x:wrists.x,y:wrists.y}
      const guide=clubGuide(frame,this.side,ankles,size,hand)
      this.previous=hand
      const a=this.address
      if (!a || Math.hypot(hand.x-a.x,hand.y-a.y)>.035*size ||
          Math.abs(ankles.x-a.feet)>.045*size) {
        this.address={...hand,size,hip:hips.x-ankles.x,feet:ankles.x,waist:hips.y,guide}
        return {phase:'SETUP',hint:'保持不動',progress:0,guide}
      }
      if (time-a.time<1200) return {phase:'SETUP',hint:'保持不動',progress:(time-a.time)/1200,guide:a.guide}
      this.address={...hand,size,hip:hips.x-ankles.x,feet:ankles.x,waist:hips.y,guide}
      this.phase='READY'
      return this.cue()
    }

    // Freeze the calibrated posture. Turning and lifting can hide a shoulder,
    // ankle or the entire grip for a few frames. Never fire on a missing sample.
    const a=this.address!
    if (!wrists || wrists.spread>a.size*.21) return this.cue()
    if (ankles && Math.abs(ankles.x-a.feet)>a.size*.23) return this.reset('重新對位')
    const hand={x:wrists.x,y:wrists.y,time}
    if (gap>maxLoss && this.phase==='BACKSWING') {
      if (hand.y>a.y-.12*a.size) return this.reset('重新對位')
      this.samples=[hand]
      this.descentAt=0
      this.previous=hand
      return this.cue()
    }
    this.previous=hand
    if (this.phase==='READY') {
      if (time-a.time>15000) return this.reset('重新對位')
      if (a.y-hand.y>=a.size*.16 && hand.y<a.waist) {
        this.phase='BACKSWING'
        this.raisedAt=time
        this.samples=[hand]
      }
      return this.cue()
    }

    if (time-this.raisedAt>6500) return this.reset('上桿逾時')
    const top=this.samples[0]
    if (hand.y<=top.y) {
      this.samples=[hand]
      this.descentAt=0
      return this.cue()
    }
    if (!this.descentAt && hand.y-top.y>.045*a.size) this.descentAt=time
    if (this.descentAt && time-this.descentAt>1500) return this.reset('下桿逾時')
    this.samples.push(hand)

    // The target line points into the camera. Use the downward pass through
    // the calibrated grip height, independent of lateral travel or handedness.
    const gate=a.y-.065*a.size
    if (hand.y<gate) return this.cue()
    const recent=this.samples.find(p=>time-p.time<=110 && p.time<time) ?? prev!
    const downward=(hand.y-recent.y)*1700/a.size/(time-recent.time)
    if (downward<1 || hand.y<=prev!.y || Math.abs(hand.x-a.x)>a.size*.26)
      return this.reset('請重新握桿')

    let speed=0
    for (let i=1;i<this.samples.length;i++) {
      const end=this.samples[i]
      let j=i-1
      while (j>0 && end.time-this.samples[j].time<48) j--
      const start=this.samples[j]
      if (end.y<=start.y) continue
      speed=Math.max(speed,Math.hypot(end.x-start.x,end.y-start.y)*1700/a.size/(end.time-start.time))
    }
    const sign=this.side==='right'?1:-1
    const hipOffset=hips && ankles ? sign*(hips.x-ankles.x-a.hip)/a.size : 0
    this.phase='IMPACT'
    this.samples=[]
    return {phase:'IMPACT',hint:'擊球！',swing:{
      speed,lowOffset:sign*(hand.x-a.x)/a.size,hipOffset,side:this.side
    }}
  }
}
