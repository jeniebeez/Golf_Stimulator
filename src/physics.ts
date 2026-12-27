export const clubs = {
  driver: { name: '開球木桿', label: 'Driver', gain: 6.8, smash: 1.46, loft: 15, cap: 82 },
  iron: { name: '七號鐵桿', label: '7-Iron', gain: 5.4, smash: 1.34, loft: 22, cap: 64 },
  pw: { name: '劈起桿', label: 'PW', gain: 4.6, smash: 1.21, loft: 31, cap: 49 },
} as const
export type Club = keyof typeof clubs
export type Side = 'left' | 'right'
export type Swing = {
  speed: number
  // Signed fractions of body height along the target line.
  lowOffset: number
  hipOffset: number
  side: Side
}

const clamp = (n: number, limit: number) => Math.min(limit, Math.max(-limit,n))
const rad = Math.PI / 180

export function simulate(club: Club, swing: Swing) {
  const c = clubs[club]
  const speed = Math.max(7, Math.min(c.cap, swing.speed*c.gain*c.smash))
  const angle = c.loft - clamp(65*swing.lowOffset, 4)
  const heading = clamp(75*swing.hipOffset + 42*swing.lowOffset, 13) * (swing.side==='right' ? -1 : 1)
  const direction = Math.abs(heading) < 2 ? '直球' : heading < 0 ? '偏左' : '偏右'
  // Semi-implicit Euler, quadratic drag. Interpolate the last step to y=0.
  const dt = 1/60
  let v = speed*Math.cos(angle*rad), vy = speed*Math.sin(angle*rad)
  let distance = 0, height = 0
  const path = [{x:0,y:0,z:0}]
  do {
    const drag = .0045*Math.hypot(v,vy)
    v -= drag*v*dt
    vy -= (9.81+drag*vy)*dt
    const dy = vy*dt
    distance += v*dt*(height+dy<0 ? -height/dy : 1)
    height = Math.max(0,height+dy)
    path.push({ x:distance*Math.sin(heading*rad), y:height, z:distance*Math.cos(heading*rad) })
  } while (height>0)
  return {speed, angle, heading, direction, path, yards:Math.round(distance/.9144)}
}
export type Shot = ReturnType<typeof simulate>
