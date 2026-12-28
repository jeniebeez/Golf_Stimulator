import { useLayoutEffect, useRef } from 'react'
import { ground, paintRange } from './landscape'
import { flightProgress, paintGolfer } from './golfer'
import type { Shot, Side } from './physics'

export function Range({shot,home=false,side,replay}:{shot?:Shot,home?:boolean,side:Side,replay:boolean}) {
  const base=useRef<HTMLCanvasElement>(null)
  const overlay=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const bg=base.current!,fg=overlay.current!
    let raf=0
    const start=performance.now()
    const draw=()=>{
      cancelAnimationFrame(raf)
      const w=bg.clientWidth,h=bg.clientHeight
      if (!w || !h) return
      const scale=Math.min(window.devicePixelRatio||1,2)
      for(const el of [bg,fg]) {
        el.width=Math.round(w*scale);el.height=Math.round(h*scale)
        el.getContext('2d')!.scale(scale,scale)
      }
      const cx=!home||window.matchMedia('(max-width: 820px)').matches?w/2:(w-Math.min(w*.45,500))*.5
      paintRange(bg.getContext('2d')!,w,h,cx,!!shot)
      if (!shot) return
      const c=fg.getContext('2d')!
      const pts=shot.path.map(({x,y,z})=>{
        const perspective=1/(1+z/78)
        // Slightly offset rear camera separates the rising and falling legs of a straight shot.
        const sideView=(perspective-.5)*Math.min(w,h)*.32*(side==='right'?1:-1)
        const surface=ground(z/.9144)*h
        return [cx+sideView+x*w*.023*perspective,surface-y*h*.028*perspective,surface]
      })
      function animate(now:number) {
        const elapsed=now-start
        const progress=flightProgress(elapsed)
        const last=Math.round((pts.length-1)*(1-(1-progress)**1.32))
        c.clearRect(0,0,w,h)
        const [x,y,surface]=pts[last]
        paintGolfer(c,pts[0][0],pts[0][1],Math.min(w/492,h/610),side,elapsed)
        if (progress<1) {
          c.fillStyle='#07342e80'
          c.beginPath()
          c.ellipse(x,surface,10-5*progress,3,0,0,Math.PI*2)
          c.fill()
        }
        c.lineCap='round'
        c.beginPath()
        pts.slice(0,last+1).forEach(([u,v])=>c.lineTo(u,v))
        c.strokeStyle='#093b4094'; c.lineWidth=6; c.stroke()
        c.strokeStyle='#fcff8c'; c.lineWidth=3; c.stroke()
        if (progress===1) {
          c.beginPath();c.ellipse(x,y,21,9,0,0,Math.PI*2)
          c.fillStyle='#e4ff7188';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke()
        }
        c.beginPath();c.arc(x,y,8-3*progress,0,Math.PI*2)
        c.fillStyle='white';c.fill();c.strokeStyle='#125043';c.lineWidth=1;c.stroke()
        if (progress<1) raf=requestAnimationFrame(animate)
      }
      raf=requestAnimationFrame(animate)
    }
    draw()
    const obs=new ResizeObserver(draw)
    obs.observe(bg)
    return ()=>{obs.disconnect();cancelAnimationFrame(raf)}
  },[shot,home,side])
  return <div aria-hidden="true" className={'scene'+(replay?' replay':'')}><canvas ref={base}/><canvas ref={overlay}/></div>
}
