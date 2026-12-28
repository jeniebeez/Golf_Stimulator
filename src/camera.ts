import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Frame } from './swing'

function hasHardwareGL() {
  const gl=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})
  if (!gl) return false
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const renderer=debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : ''
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return !/swiftshader|llvmpipe|softpipe|software/i.test(renderer)
}

async function loadModel() {
  const { PoseLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
  const base = import.meta.env.BASE_URL+'vision'
  const vision = await FilesetResolver.forVisionTasks(base)
  const create = (delegate: 'CPU'|'GPU') => PoseLandmarker.createFromOptions(vision, {
    baseOptions:{modelAssetPath:base+'/pose_landmarker_lite.task',delegate},
    runningMode:'VIDEO',
    numPoses:1,
    minTrackingConfidence:.5,
  })
  if (!hasHardwareGL()) return create('CPU')
  try { return await create('GPU') }
  catch { return await create('CPU') }
}

export function cameraError(e:unknown) {
  switch ((e as Error)?.name) {
    case 'NotAllowedError': return '相機權限未開啟。請到瀏覽器的網站設定允許使用相機，再試一次。'
    case 'NotFoundError': return '找不到相機，請改用有前鏡頭的裝置。'
    case 'NotReadableError': return '相機可能正由其他程式使用，請關閉後再試。'
    case 'SecurityError': return '請透過 HTTPS 在 Safari 或 Chrome 開啟練習場。'
    default: return '無法啟動相機，請確認瀏覽器權限或重新整理。'
  }
}

export function openCamera(video:HTMLVideoElement, callbacks:{
  status:(s:string)=>void, failed:(s:string)=>void, frame:(f:Frame)=>void,
  paused:()=>boolean, reset:()=>void, rotation:()=>number
}) {
  let stream:MediaStream|undefined, model:PoseLandmarker|undefined
  let closed=false, raf=0, lastTime=-1, lastWidth=0, lastHeight=0

  const finder=video.parentElement!
  const rotated=document.createElement('canvas')
  let turns=0, visibleWidth=0, preview={width:0,height:0}

  function layout() {
    const rawWidth=video.videoWidth, rawHeight=video.videoHeight
    if (!rawWidth || !rawHeight) return
    const w=finder.clientWidth, h=finder.clientHeight
    preview={width:w,height:h}
    const swap=turns%2!==0
    const width=swap?rawHeight:rawWidth, height=swap?rawWidth:rawHeight
    const portrait=h>w
    video.style.width=(swap?h:w)+'px'
    video.style.height=(swap?w:h)+'px'
    video.style.transform='translate(-50%, -50%) scaleX(-1) rotate('+turns*90+'deg)'
    video.style.objectFit=portrait?'cover':'contain'
    visibleWidth=portrait?Math.min(width,height*w/h):width
    if (turns) {
      rotated.width=width
      rotated.height=height
    }
  }
  const observer=new ResizeObserver(layout)
  observer.observe(finder)

  function orientedInput() {
    if (!turns) return video
    // Match the preview's quarter-turn before inference. Only the preview is mirrored.
    const ctx=rotated.getContext('2d')!
    ctx.setTransform(1,0,0,1,rotated.width/2,rotated.height/2)
    ctx.rotate(turns*Math.PI/2)
    ctx.drawImage(video,-video.videoWidth/2,-video.videoHeight/2)
    return rotated
  }

  function pageHide() {
    fail('練習已暫停，請重新開啟相機。')
  }
  function visibility() {
    lastTime=video.currentTime
    callbacks.reset()
    if (!document.hidden) video.play().catch(()=>fail('請重新啟動相機。'))
  }
  function close() {
    if (closed) return
    closed=true
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pagehide',pageHide)
    observer.disconnect()
    video.removeEventListener('resize',layout)
    cancelAnimationFrame(raf)
    stream?.getTracks().forEach(t=>t.stop())
    video.srcObject=null
    model?.close()
  }
  function fail(message:string) {
    if (closed) return
    close()
    callbacks.failed(message)
  }

  function loop(now:number) {
    if (closed || !model) return
    const {currentTime,videoWidth:width,videoHeight:height}=video
    if (!document.hidden && !callbacks.paused() && video.readyState>=2 &&
        width && height && lastTime!==currentTime) {
      lastTime=currentTime
      if (width!==lastWidth || height!==lastHeight || turns!==callbacks.rotation()) {
        turns=callbacks.rotation()
        layout()
        callbacks.reset()
        lastWidth=width
        lastHeight=height
      }
      try {
        const pose=model.detectForVideo(orientedInput(),now)
        callbacks.frame({time:now,visibleWidth,preview,width:turns%2?height:width,
          height:turns%2?width:height,points:pose.landmarks[0]??[]})
      } catch {
        fail('姿態追蹤中斷。請重試，或切換至示範模式。')
        return
      }
    }
    raf=requestAnimationFrame(loop)
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) return fail(cameraError({name:'SecurityError'}))
    callbacks.status('等待相機授權')
    try {
      const portrait=window.matchMedia('(orientation: portrait)').matches
      stream = await navigator.mediaDevices.getUserMedia({
        audio:false,video:{
          facingMode:{ideal:'user'},aspectRatio:{ideal:portrait?9/16:16/9},
          width:{ideal:portrait?540:960},height:{ideal:portrait?960:540},frameRate:{ideal:30}
        }
      })
      if (closed) { stream.getTracks().forEach(t=>t.stop()); return }
      stream.getVideoTracks()[0].onended=()=>fail('相機已中斷，請重新連線。')
      document.addEventListener('visibilitychange',visibility)
      window.addEventListener('pagehide',pageHide)
      video.addEventListener('resize',layout)
      video.srcObject=stream
      await video.play()
      layout()
    } catch(e) { return fail(cameraError(e)) }
    if (closed) return
    callbacks.status('載入姿態模型中')
    try {
      model=await loadModel()
      if (closed) { model.close(); return }
      callbacks.status('')
      raf=requestAnimationFrame(loop)
    } catch { fail('無法載入姿態模型。首次使用請保持網路連線，稍後再試。') }
  }
  void start()
  return close
}
