import type { Side } from './physics'

export const contactMs=1700
const flightMs=2620
export const resetMs=contactMs+flightMs+2000
export const flightProgress=(ms:number)=>Math.max(0,Math.min(1,(ms-contactMs)/flightMs))

// Rear three-quarter view, in local units relative to the ball. The shaft
// foreshortens as it swings toward and away from the viewer.
const poses=[
  // ms, hands x/y, club face x/y, trail elbow x/y, shoulder turn, weight shift
  [0,   -82,-150,    -9,   3,  -135,-208, 0,0],
  [490, -82,-150,    -9,   3,  -135,-208, 0,0],
  [760, -98,-146,   -57,  10,  -148,-201, .26,-.12],
  [940, -130,-171, -204,-106,  -182,-218, .56,-.21],
  [1120,-164,-240, -273,-351,  -213,-233, .85,-.25],
  [1300,-165,-307, -144,-479,  -220,-253, 1,-.22],
  [1410,-156,-321,  -56,-446,  -216,-261, 1,-.1],
  [1510,-158,-285, -159,-455,  -205,-236, .86,.04],
  [1600,-130,-195, -260,-227,  -170,-209, .47,.14],
  [1660, -96,-156, -130, -40,  -143,-202, .12,.2],
  [contactMs,-76,-150,0,   0,  -124,-205, -.1,.27],
  [1750, -56,-174,   78, -85,  -108,-212, -.39,.44],
  [1830, -46,-222,   95,-266,   -93,-232, -.66,.66],
  [1930, -65,-282,    4,-445,   -86,-259, -.9,.87],
  [2070,-142,-308, -266,-404,   -91,-272, -1,1],
  [2280,-168,-295, -277,-198,   -94,-265, -1,1],
  [2500,-169,-294, -273,-195,   -95,-264, -1,1],
]

export function poseAt(ms:number) {
  let i=0
  while (i<poses.length-2 && poses[i+1][0]<ms) i++
  const a=poses[i],b=poses[i+1]
  const t=Math.max(0,Math.min(1,(ms-a[0])/(b[0]-a[0])))
  const prev=poses[Math.max(0,i-1)],next=poses[Math.min(poses.length-1,i+2)]
  // Cubic interpolation keeps the club moving smoothly through contact.
  function joint(j:number) {
    const v0=a[j]===b[j]?0:(b[j]-prev[j])/2
    const v1=a[j]===b[j]?0:(next[j]-a[j])/2
    return a[j]+(b[j]-a[j])*t*t*(3-2*t)+t*(1-t)*((1-t)*v0-t*v1)
  }
  return {handX:joint(1),handY:joint(2),tipX:joint(3),tipY:joint(4),
    elbowX:joint(5),elbowY:joint(6),turn:joint(7),shift:joint(8)}
}

type Ctx=CanvasRenderingContext2D
export function paintGolfer(c:Ctx,x:number,y:number,scale:number,side:Side,ms:number) {
  const fade=Math.max(0,(ms-contactMs-440)/460)
  if (fade>=1) return
  c.save()
  c.translate(x,y)
  c.scale(side==='right'?scale:-scale,scale)
  c.globalAlpha=1-fade
  const {handX:hx,handY:hy,tipX:tx,tipY:ty,elbowX:ex,elbowY:ey,turn,shift}=poseAt(ms)
  const finish=Math.max(0,-turn)
  const hip=-171+32*shift, waist=-174-9*finish
  const shoulder=-133+14*shift-16*finish, sy=-274-23*finish
  const near=shoulder-25-16*turn-21*finish, far=shoulder+23+6*turn+12*finish
  const navy='#102638',skin='#eda16f',shade='#ac583e',white='#fcfff6'
  function oval(px:number,py:number,w:number,h:number,color:string) {
    c.beginPath();c.ellipse(px,py,w,h,0,0,2*Math.PI);c.fillStyle=color;c.fill()
  }
  function path(d:string,color:string|CanvasGradient) {
    c.fillStyle=color;c.fill(new Path2D(d))
  }
  function line(x1:number,y1:number,x2:number,y2:number,r:number,color:string) {
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2)
    c.strokeStyle=color;c.lineWidth=r;c.lineCap='round';c.stroke()
  }
  // A tapered, shaded limb between two articulated joints.
  function limb(ax:number,ay:number,bx:number,by:number,r:number,s:number,dark:string,light:string) {
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax))
    const length=Math.hypot(bx-ax,by-ay)
    const g=c.createLinearGradient(0,-r,0,r)
    g.addColorStop(0,light);g.addColorStop(.65,dark);g.addColorStop(1,dark)
    c.beginPath();c.arc(0,0,r,Math.PI/2,Math.PI*1.5)
    c.arc(length,0,s,-Math.PI/2,Math.PI/2);c.closePath()
    c.fillStyle=g;c.fill();c.restore()
  }
  function shoe(px:number,py:number,lift:number) {
    c.save();c.translate(px,py);c.rotate(lift)
    path('M-30 -16 Q-19 -10 -8 -17 L3 -9 Q19 -7 19 1 Q16 7 -31 5 Z',white)
    path('M-32 0 Q-5 3 19 -1 L19 5 Q0 10 -32 6 Z',navy)
    path('M-29 -12 L-12 -3 L-23 -3 Z','#13948b')
    line(-9,-11,-4,-12,2,navy);line(-4,-8,1,-9,2,navy)
    c.restore()
  }
  oval(-127,6,134,10,'#0e372c42')
  oval(-171,2,55,6,'#0b2d2ba1')
  const knee=-109+10*shift, heel=-200+38*finish
  shoe(-99,-27,0)
  limb(hip+14,waist+8,knee,-106,24,17,navy,'#355267')
  limb(knee,-106,-118,-44,17,12,navy,'#294456')
  shoe(heel+19,1,finish*.94)
  limb(hip-12,waist+10,-178+44*finish,-88,27,18,'#182d43','#476580')
  limb(-178+44*finish,-88,heel,-14-13*finish,18,12,'#172a40','#405e72')
  oval(hip,waist+10,36,20,'#1a3448')
  line(hip-29,waist+2,hip+29,waist+2,9,navy)
  line(hip+12,waist+2,hip+20,waist+2,7,'#b7c9c5')

  // Lead arm, polo, collar and the moving shoulder line.
  const leadX=(far+hx)*.5+7, leadY=(sy+hy)*.5+11
  limb(far,sy,leadX,leadY,13,10,shade,skin)
  limb(leadX,leadY,hx,hy,10,7,shade,skin)
  limb(far,sy,far*.48+leadX*.52,sy*.48+leadY*.52,18,15,'#006161','#0aaba0')
  limb(shoulder,sy-24,shoulder,sy,15,18,shade,skin)
  const polo=c.createLinearGradient(hip-38,waist,shoulder+34,sy)
  polo.addColorStop(0,'#034847');polo.addColorStop(.67,'#00877c');polo.addColorStop(1,'#21c6ac')
  path(`M${hip-33} ${waist} Q${hip-34} ${sy+42} ${near-10} ${sy+4}
    Q${near-4} ${sy-22} ${shoulder} ${sy-14}
    Q${far+14} ${sy-17} ${far+14} ${sy+21}
    L${hip+31} ${waist} Q${hip} ${waist+6} ${hip-33} ${waist}`,polo)
  line(shoulder-16,sy-14,shoulder+12,sy-11,8,'#024f50')
  line(near,sy+7,far,sy+12,4,'#bff26c')
  line(hip-24,waist-12,hip+8,waist-17,3,'#0d7069')

  // The club passes behind the shoulder on the follow-through.
  function club() {
    line(hx,hy,tx,ty,5,navy)
    line(hx+1,hy,tx+1,ty,1.9,'#ebffff')
    line(hx,hy,hx+(tx-hx)*.2,hy+(ty-hy)*.2,8,navy)
    c.save();c.translate(tx,ty);c.rotate(Math.atan2(ty-hy,tx-hx)-1.14)
    path('M-5 -8 L3 -5 Q14 -10 15 0 L12 6 Q-8 9 -5 -8',navy)
    path('M-2 -4 L11 -6 L10 2 L-3 4 Z','#bfd3d9')
    c.restore()
  }
  if (ms>2000) club()
  c.save()
  c.translate(shoulder+15-14*finish,sy-42)
  c.rotate(.43-.55*finish)
  oval(0,0,24,28,'#412832')
  c.save()
  c.translate(20*finish,0);c.scale(1-.9*finish,1)
  oval(10,5,17,23,skin)
  path('M21 -2 L30 9 L23 10 L21 19 Q17 29 5 23 L-2 5 Z',skin)
  oval(21,1,1.8,2.3,navy)
  oval(-5,6,6,8,'#d8845d')
  c.restore()
  path('M-26 -3 Q-26 -33 1 -33 Q24 -32 25 -9 L12 -5 Q-2 -6 -26 -3','#d4e3dc')
  path('M-19 -14 Q-10 -37 11 -31 Q24 -26 25 -9 L-5 -8 Z',white)
  c.save();c.scale(1-.46*finish,1)
  path('M4 -9 Q40 -15 43 -6 Q35 -3 5 -3 Z',navy)
  c.restore()
  line(-22,-6,9,-7,3,white)
  c.restore()

  if (ms<=2000) club()
  const trail=near+53*finish
  limb(trail,sy+4,ex,ey,14,11,shade,skin)
  limb(trail,sy+4,trail*.42+ex*.58,(sy+4)*.42+ey*.58,19,16,'#016760','#14baa2')
  limb(ex,ey,hx,hy,11,7,'#c16a48','#ffbe88')
  oval(hx,hy,11,10,'#b8d1cb')
  oval(hx+2,hy-3,9,8,white)
  line(hx-6,hy-5,hx-4,hy+2,3,navy)
  const spark=(ms-contactMs)/190
  if (spark>=0 && spark<1) {
    c.globalAlpha=1-spark
    for (let i=0;i<7;i++) {
      const angle=-.3-i*.43,dx=Math.cos(angle),dy=Math.sin(angle)
      const r=10+spark*32
      line(dx*r,dy*r,dx*(r+14),dy*(r+14),3,white)
    }
  }
  c.restore()
}
