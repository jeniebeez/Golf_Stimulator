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
    d.update(frame(1400,pos(.41),.58))
    const hit = d.update(frame(1440,pos(.59),.62))
    assert.equal(hit.phase,'IMPACT')
    assert.ok(hit.swing && hit.swing.speed > 2)
    assert.ok(!d.update(frame(1480,pos(.67),.57)).swing)
  })
}

test('occlusion and missing landmarks invalidate the lock', () => {
  for (const id of [0,11,12,15,16,23,24,27,28]) {
    const d = ready()
    const lost = frame(1240)
    lost.points[id].visibility = .1
    assert.equal(d.update(lost).phase, 'SETUP')
  }
  assert.equal(ready().update({...frame(1240),points:[]}).phase,'SETUP')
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

test('wrong direction, stale signal, high crossing and timeout never fire', () => {
  const d=ready()
  assert.notEqual(d.update(frame(1240,.8,.32)).phase,'BACKSWING')
  for(const reason of ['gap','expired','high','duplicate']) {
    const r=ready()
    r.update(frame(1240,.24,.35))
    if (reason==='expired') for(let t=1280;t<2800;t+=40) r.update(frame(t,.24,.35))
    const res=r.update(frame(({gap:1700,expired:2800,high:1280,duplicate:1240})[reason]!, .59,reason==='high'?.22:.61))
    assert.ok(!res.swing)
    if (reason==='gap'||reason==='expired') assert.equal(res.phase,'SETUP')
  }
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

test('a slow return after lifting hands does not count', () => {
  const d=ready()
  d.update(frame(1240,.24,.35))
  for(let i=0;i<=12;i++) {
    const r=d.update(frame(1280+40*i,.275+.023*i,.61))
    assert.ok(!r.swing)
  }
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
