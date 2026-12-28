// Preview the built app unless BASE points to a running instance.
import { readFileSync } from 'node:fs'
import { preview } from "vite"
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const url=process.env.BASE||'http://127.0.0.1:4173/Golf_Stimulator/'
const server=process.env.BASE?null:await preview({preview:{host:"127.0.0.1",port:4173,strictPort:true}})
const browser=await chromium.launch({
  executablePath:process.env.CHROME||'/usr/bin/brave-browser',
  args:['--use-fake-device-for-media-stream','--enable-unsafe-swiftshader','--disable-extensions','--disable-background-networking']
})
const errors=[],requests=[]
try {
  const context=await browser.newContext({permissions:['camera'],viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const page=await context.newPage()
  page.setDefaultTimeout(15000)
  const click=name=>page.getByRole('button',{name}).click()
  const visible=selector=>page.locator(selector).waitFor({state:'visible'})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{
    if (m.type()==='error' || m.text().includes('delegate')) console.log('console',m.text().slice(0,180))
  })
  page.on('request',r=>requests.push([r.method(),r.url()]))
  page.on('response',r=>{if (r.status()>=400) errors.push(r.status()+' '+r.url())})
  const poseImage=process.env.POSE_IMAGE?readFileSync(process.env.POSE_IMAGE,'base64'):null
  await page.addInitScript(poseImage=>{
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    window.attempts=0
    navigator.mediaDevices.getUserMedia=async options=>{
      window.attempts++
      if (window.deny) throw new DOMException('Denied','NotAllowedError')
      if (poseImage) {
        const img=new Image()
        img.src='data:image/jpeg;base64,'+poseImage
        await img.decode()
        const canvas=document.createElement('canvas')
        canvas.width=img.width
        canvas.height=img.height
        const ctx=canvas.getContext('2d')
        window.stream=canvas.captureStream(30)
        function tick(){
          if (!window.stream.active) return
          ctx.drawImage(img,0,0)
          requestAnimationFrame(tick)
        }
        tick()
      } else window.stream=await get(options)
      return window.stream
    }
  },poseImage)
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
  await visible('h1')
  assert.equal(await page.title(),'Golf Stimulator 高爾夫模擬器')
  assert.equal(await page.locator('.wordmark').innerText(),'Golf Stimulator')
  assert.equal(await page.locator('h1').innerText(),'高爾夫模擬器')
  for (const [width,height] of [[1280,800],[320,640],[375,667],[390,844]]) {
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
    assert.ok(await page.locator('.wordmark').evaluate(el=>
      el.getBoundingClientRect().right<=el.nextElementSibling.getBoundingClientRect().left &&
      el.getBoundingClientRect().height<=45))
    assert.ok(await page.locator('.primary').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight))
  }
  await click('如何練習')
  await click('知道了')
  await click('Driver')
  await click('左打')
  await click('開始練習')
  await page.getByRole('button',{name:'關閉',exact:true}).click()
  await click('關閉音效')
  await click('開啟音效')
  assert.equal(await page.evaluate(()=>window.attempts),0)
  await click('體驗示範')
  const results=[]
  for (const power of ['輕揮','標準揮桿','全力揮']) {
    await click(power)
    await click('模擬擊球')
    await visible('.scene.replay')
    assert.equal(await page.locator('.result').count(),0)
    await visible('.result')
    assert.equal(await page.locator('.scene.replay').count(),0)
    const yards=Number(await page.locator('.result strong').innerText())
    results.push(yards)
    assert.match(await page.locator('.result').innerText(),/示範.*Driver/)
    assert.ok(await page.locator('.result strong').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=48))
    await visible('.demo-panel')
  }
  assert.ok(results[0]<results[1]&&results[1]<results[2])
  assert.equal(await page.evaluate(()=>window.attempts),0)
  console.log('PASS responsive layout, demo, reset, simulated Driver carry:',results)
  await click('模擬擊球')
  await visible('.scene.replay')
  await click('結束練習')
  await page.evaluate(()=>window.deny=true)
  await click('開始練習')
  await click('已確認安全')
  await visible('.problem')
  assert.match(await page.locator('.problem').innerText(),/權限/)
  await page.evaluate(()=>window.deny=false)
  await click('重試')
  await page.locator('.hint,.problem').first().waitFor({timeout:90000})
  if(await page.locator('.problem').isVisible()) throw new Error(await page.locator('.problem').innerText())
  await visible('.session small')
  assert.equal(await page.locator('.result,.scene.replay').count(),0)
  assert.match(await page.locator('.session').innerText(),/Driver · 左打/)
  if (poseImage) {
    await page.getByText('雙手握桿',{exact:true}).waitFor({timeout:10000})
    console.log('PASS pose fixture recognized with separated hands')
  }
  console.log('PASS permission recovery, real pose model with synthetic video:',await page.locator('.session').innerText())
  const checkPortrait=async()=>{
    await page.waitForFunction(()=>{
      const frame=document.querySelector('.viewfinder').getBoundingClientRect()
      const v=document.querySelector('video')
      const bounds=v.getBoundingClientRect()
      const hint=document.querySelector('.hint strong')
      const overlay=document.querySelector('.hint').getBoundingClientRect()
      const guide=document.querySelector('.framing').getBoundingClientRect()
      return [frame,guide].every(r=>r.top===0 && r.left===0 &&
          Math.abs(r.right-innerWidth)<1 && Math.abs(r.bottom-innerHeight)<1) &&
        overlay.top>document.querySelector('header').getBoundingClientRect().bottom &&
        overlay.bottom<frame.bottom*.8 && overlay.left>=0 && overlay.right<=innerWidth &&
        frame.height>frame.width && Math.abs(bounds.height-frame.height)<1 &&
        Math.abs(bounds.width-frame.width)<1 && Math.abs(bounds.left-frame.left)<1 &&
        Math.abs(bounds.top-frame.top)<1 && getComputedStyle(v).objectFit==='cover' &&
        parseFloat(getComputedStyle(hint).fontSize)>=32 && hint.scrollWidth<=innerWidth
    })
  }
  for(const [width,height] of [[320,640],[375,667],[390,844]]) {
    await page.setViewportSize({width,height})
    await checkPortrait()
  }
  await click('旋轉畫面')
  await page.waitForFunction(()=>document.querySelector('video').style.transform.includes('90deg'))
  await checkPortrait()
  assert.equal(await page.evaluate(()=>window.attempts),2)
  await click('結束練習')
  await page.waitForFunction(()=>window.stream.getTracks().every(t=>t.readyState==='ended'))
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  const manifest=await page.evaluate(async()=> (await fetch(document.querySelector('link[rel="manifest"]').href)).json())
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.name,await page.title())
  assert.equal(manifest.short_name,'Golf Stimulator')
  assert.equal(new URL(manifest.start_url,url).pathname,new URL(url).pathname)
  assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512'])
  console.log('PASS camera framing, PWA metadata and active service worker')
  await context.setOffline(true)
  await page.reload({waitUntil:'domcontentloaded'})
  await visible('h1')
  await click('開始練習')
  await click('已確認安全')
  await visible('.session small')
  await click('結束練習')
  console.log('PASS released tracks and offline restart with model')
  assert.deepEqual(requests.filter(([method])=>method!=='GET'),[])
  assert.deepEqual(errors,[])
  console.log('PASS no upload requests or page errors')
  await context.close()
  if(!process.env.BASE) {
    const sim=await browser.newContext({permissions:['camera'],serviceWorkers:'block',viewport:{width:375,height:667}})
    const replay=await sim.newPage()
    replay.on('pageerror',e=>errors.push(String(e)))
    await replay.route('**/vision_bundle-*.js',route=>route.fulfill({
      contentType:'application/javascript',path:'tests/replay.mjs'
    }))
    await replay.goto(url)
    await replay.getByText('開始練習').click()
    await replay.getByText('已確認安全，開啟相機').click()
    await replay.getByLabel('旋轉畫面').click()
    for(let n=1;n<=2;n++) {
      await replay.locator('.guide.locked').waitFor({timeout:8000})
      await replay.getByText('請上桿',{exact:true}).waitFor()
      assert.equal(await replay.locator('.silhouette').count(),0)
      await replay.locator('.club-guide').waitFor()
      assert.ok(await replay.locator('.club-guide').evaluate(svg=>{
        const [grip,ball]=Array.from(svg.querySelectorAll('circle'),el=>el.getBoundingClientRect())
        return grip.left>innerWidth/2 && ball.left>grip.right &&
          ball.right<innerWidth && ball.bottom<svg.getBoundingClientRect().bottom
      }))
      assert.ok(await replay.evaluate(()=>window.rotationAligned))
      await replay.evaluate(()=>{window.startSwing=true})
      await replay.getByText('向下揮桿',{exact:true}).waitFor({timeout:3000})
      assert.equal(await replay.locator('.club-guide').count(),0)
      await replay.locator('.scene.replay').waitFor({timeout:5000})
      await replay.locator('.result').waitFor({timeout:6000})
      assert.ok(await replay.locator('.result strong').innerText()>0)
      await replay.locator('.camera-view:not(.conceal) .guide').waitFor({timeout:8000})
    }
    await replay.getByLabel('結束練習').click()
    assert.deepEqual(errors,[])
    console.log('PASS two hands-free practice cycles with replayed pose landmarks')
  }
} finally { await browser.close(); server?.httpServer.close() }
