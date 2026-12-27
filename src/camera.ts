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
  paused:()=>boolean, reset:()=>void
}) {
  let stream:MediaStream|undefined, model:PoseLandmarker|undefined
  let closed=false, raf=0, lastTime=-1, lastWidth=0, lastHeight=0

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
      if (width!==lastWidth || height!==lastHeight) {
        callbacks.reset()
        lastWidth=width
        lastHeight=height
      }
      try {
        const pose=model.detectForVideo(video,now)
        callbacks.frame({time:now,width,height,points:pose.landmarks[0]??[]})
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
      stream = await navigator.mediaDevices.getUserMedia({
        audio:false,video:{facingMode:'user',width:{ideal:540},height:{ideal:960},frameRate:{ideal:30}}
      })
      if (closed) { stream.getTracks().forEach(t=>t.stop()); return }
      stream.getVideoTracks()[0].onended=()=>fail('相機已中斷，請重新連線。')
      document.addEventListener('visibilitychange',visibility)
      window.addEventListener('pagehide',pageHide)
      video.srcObject=stream
      await video.play()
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
