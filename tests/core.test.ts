import test from 'node:test'
import assert from 'node:assert/strict'
import { SwingDetector, type Frame } from '../src/swing.ts'
import { simulate, type Swing } from '../src/physics.ts'

function frame(time: number, x = .5, y = .61): Frame {
  const points = Array.from({length: 33}, () => ({ x: .5, y: .5, visibility: 1 }))
  points[0].y = .11
  for (const [a,b,dy] of [[11,12,.26],[23,24,.5],[27,28,.92]]) {
    points[a] = { x:.64, y:dy, visibility:1 }
    points[b] = { x:.36, y:dy, visibility:1 }
  }
  for (const id of [15,16]) points[id] = { x, y, visibility:1 }
  return {time, width:540, height:960, points}
}

function ready(side: 'right'|'left' = 'right') {
  const d = new SwingDetector(side)
  for (let t = 0; t < 1200; t+=40) assert.equal(d.update(frame(t)).phase,'SETUP')
  assert.equal(d.update(frame(1200)).phase, 'READY')
  return d
}

for (const side of ['right','left'] as const) {
  test(side + ' swing crosses between frames and fires once', () => {
    const d = ready(side)
    const pos = (x:number) => side === 'right' ? x : 1-x
    assert.equal(d.update(frame(1240,pos(.32),.51)).phase,'READY')
    assert.equal(d.update(frame(1280,pos(.22),.35)).phase,'BACKSWING')
    d.update(frame(1320,pos(.18),.24))
    d.update(frame(1360,pos(.28),.39))
    d.update(frame(1400,pos(.41),.51))
    const hit = d.update(frame(1440,pos(.59),.62))
    assert.equal(hit.phase,'IMPACT')
    assert.ok(hit.swing && hit.swing.speed > 2)
    assert.ok(!d.update(frame(1480,pos(.67),.57)).swing)
  })
}

for (const side of ['left','right'] as const) {
  test(side+' profile, one visible wrist, stationary top and vertical return', () => {
    const d=new SwingDetector(side)
    function feed(time:number,y:number) {
      const f=frame(time,side==='right'?.25:.75,y)
      for (const i of [11,15,23,27]) f.points[i+(side==='right'?1:0)].visibility=.05
      for (const i of [11,12,23,24,27,28]) f.points[i].x=.5
      return d.update(f)
    }
    for(let t=0;t<1200;t+=100) feed(t,.6)
    assert.equal(feed(1200,.6).phase,'READY')
    assert.equal(feed(1320,.32).phase,'BACKSWING')
    for(let t=1450;t<=3450;t+=125) assert.equal(feed(t,.23).phase,'BACKSWING')
    assert.equal(feed(3540,.39).phase,'BACKSWING')
    assert.ok(feed(3620,.58).swing)
    assert.ok(!feed(3670,.61).swing)
  })
}

test('brief loss holds the lock, prolonged loss clears it without an impact',()=>{
  const d=ready()
  const lost=(time:number)=>d.update({...frame(time),points:[]})
  assert.equal(lost(1290).phase,'READY')
  const top=frame(1410,.54,.28)
  for(const i of [0,11,12,23,27]) top.points[i].visibility=0
  assert.equal(d.update(top).phase,'BACKSWING')
  assert.equal(lost(1520).phase,'BACKSWING')
  assert.equal(lost(1750).phase,'BACKSWING')
  assert.equal(lost(1900).phase,'SETUP')
  assert.equal(d.update(frame(1920)).swing,undefined)
})

test('a single frame of misidentified wrists cannot discard the backswing',()=>{
  const d=ready()
  d.update(frame(1280,.48,.23))
  const glitch=frame(1320)
  glitch.points[15].x=.1
  glitch.points[16].x=.9
  assert.equal(d.update(glitch).phase,'BACKSWING')
  assert.ok(d.update(frame(1440,.48,.58)).swing)
})

test('walking, separated hands and low waggles do not trigger', () => {
  const d = new SwingDetector('right')
  for(let i=0;i<80;i++) {
    const f = frame(i*40,.5+Math.sin(i/2)*.11)
    assert.equal(d.update(f).phase,'SETUP')
    f.points[15].x=.2
    f.points[16].x=.8
    assert.equal(d.update({...f,time:f.time+15}).phase,'SETUP')
  }
  const r=ready()
  for(let i=1;i<35;i++) assert.ok(!r.update(frame(1200+i*40,i%2?.37:.61)).swing)
})

test('no strike from a horizontal pass, stale signal or duplicate frame',()=>{
  const d=ready()
  d.update(frame(1240,.24,.35))
  assert.ok(!d.update(frame(1240,.59,.61)).swing)
  assert.ok(!d.update(frame(1280,.59,.35)).swing)
  assert.equal(d.update(frame(1800)).phase,'SETUP')
})

test('lowering the club slowly, then moving horizontally never fires',()=>{
  const d=ready()
  d.update(frame(1300,.5,.29))
  for(let i=1;i<=16;i++) assert.ok(!d.update(frame(1300+i*75,.5,.29+i*.02)).swing)
  assert.ok(!d.update(frame(2570,.7,.61)).swing)
})

const base: Swing = {speed:6,lowOffset:0,hipOffset:0,side:'right'}
test('flight is deterministic, starts and ends on the ground', () => {
  const shot=simulate('iron',base)
  assert.deepEqual(simulate('iron',base),shot)
  assert.equal(shot.path[0].y,0)
  assert.equal(shot.path.at(-1)?.y,0)
  assert.ok(shot.path.every(p=>p.y>=0 && Number.isFinite(p.z)))
  assert.ok(shot.path[10].y>0)
  assert.equal(shot.direction,'直球')
})
test('clubs and effort order carry and avoid runaway speeds', () => {
  const yards=(speed:number)=>simulate('iron',{...base,speed}).yards
  assert.ok(yards(3)<80)
  assert.ok(yards(8)>150)
  assert.ok(yards(3)<yards(6) && yards(6)<yards(8))
  assert.ok(yards(90)<300)
  assert.ok(simulate('driver',base).yards>yards(6))
  assert.ok(simulate('pw',base).yards<yards(6))
})
test('side, weight transfer and low point affect path', () => {
  const s = {...base,hipOffset:.08,lowOffset:.04}
  const shot=simulate('iron',s)
  assert.notEqual(shot.angle,simulate('iron',base).angle)
  assert.notEqual(shot.direction,'直球')
  assert.notEqual(shot.direction,simulate('iron',{...s,side:'left'}).direction)
})

test('crossing the old horizontal threshold at constant height never fires', () => {
  const d=ready()
  d.update(frame(1240,.27,.3))
  for(let i=1;i<=9;i++) d.update(frame(1240+100*i,.3,.3+.03*i))
  assert.ok(!d.update(frame(2190,.63,.57)).swing)
})
test('a stationary hip offset at address produces no weight shift', () => {
  const d=new SwingDetector('right')
  const feed=(f:Frame) => {
    for(const id of [23,24]) f.points[id].x+=.09
    return d.update(f)
  }
  for(let t=0;t<=1200;t+=40) feed(frame(t))
  feed(frame(1240,.27,.36))
  feed(frame(1280,.38,.5))
  assert.equal(feed(frame(1320,.51,.62)).swing?.hipOffset,0)
})

test('the grip may leave the top of the frame if the body is still tracked',()=>{
  const d=ready()
  d.update(frame(1270,.51,.28))
  for(let t=1370;t<2470;t+=100) {
    const f=frame(t)
    f.points[15].visibility=f.points[16].visibility=0
    assert.equal(d.update(f).phase,'BACKSWING')
  }
  assert.equal(d.update(frame(2470,.5,.31)).phase,'BACKSWING')
  assert.ok(d.update(frame(2590,.5,.61)).swing)
})

test('cannot infer a full descent across a long wrist occlusion',()=>{
  const d=ready()
  d.update(frame(1270,.51,.28))
  for(let t=1370;t<2470;t+=100) {
    const f=frame(t)
    f.points[15].visibility=f.points[16].visibility=0
    d.update(f)
  }
  assert.ok(!d.update(frame(2470)).swing)
})

for (const side of ['right','left'] as const) {
  test(side+' address guide stays in the cropped mirror and clears on lift',()=>{
    const detector=new SwingDetector(side)
    const sample=(t:number,y=.61)=>{
      const f=frame(t,side==='right'?.43:.57,y)
      return {...f,width:1280,height:720,preview:{width:360,height:640}}
    }
    const spread=sample(0)
    spread.points[15].x=.2
    spread.points[16].x=.8
    assert.ok(detector.update(spread).guide)
    let reading=detector.reset()
    for(let t=100;t<=1300;t+=100) reading=detector.update(sample(t))
    const g=reading.guide!
    assert.equal(reading.phase,'READY')
    assert.ok(Math.abs(g.x-(180+(side==='right'?1:-1)*.07*1280*640/720))<.01)
    assert.ok(Math.abs(g.y-.61*640)<.01)
    assert.ok(g.ballY>g.y && g.ballY<640)
    assert.ok(g.ballX>10 && g.ballX<350)
    assert.ok(side==='right'?g.ballX>g.x:g.ballX<g.x)
    assert.deepEqual(detector.update(sample(1400,.57)).guide,g)
    assert.equal(detector.update(sample(1500,.3)).guide,undefined)
    assert.equal(detector.reset().guide,undefined)
    assert.equal(detector.update({...sample(1600),points:[]}).guide,undefined)
  })
}
