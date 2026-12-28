import test from 'node:test'
import assert from 'node:assert/strict'
import { contactMs, flightProgress, poseAt, resetMs } from '../src/golfer.ts'

test('the tee holds one ball until the club arrives, then flight advances through the finish',()=>{
  const top=poseAt(contactMs-400)
  assert.ok(top.handY<poseAt(0).handY-100)
  assert.equal(flightProgress(contactMs-1),0)
  assert.equal(flightProgress(contactMs),0)
  assert.equal(poseAt(contactMs).tipX,0)
  assert.equal(poseAt(contactMs).tipY,0)
  assert.ok(poseAt(contactMs+250).tipY<-100)
  assert.ok(flightProgress(contactMs+250)>0)
  assert.ok(flightProgress(contactMs+250)<flightProgress(contactMs+1000))
  assert.equal(flightProgress(resetMs-1900),1)
})
