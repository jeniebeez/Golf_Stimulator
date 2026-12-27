// Browser-only profile replay with an occluded far side and no lateral swing.
export const FilesetResolver={forVisionTasks:async()=>({})}
let started=0
export const PoseLandmarker={
  async createFromOptions(){
    return {
      close(){},
      detectForVideo(input,now) {
        const video=document.querySelector('video')
        window.rotationAligned=input instanceof HTMLCanvasElement &&
          input.width===video.videoHeight && input.height===video.videoWidth
        const points=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}))
        points[0].y=.11
        for(const id of [11,12]) points[id].y=.26
        for(const id of [27,28]) points[id].y=.92
        for(const id of [12,16,24,28]) points[id].visibility=.02
        let y=.61
        if(window.startSwing) {
          if (!started) started=now
          const dt=now-started
          y=dt<1900?.25:dt<2000?.39:.61
          if (dt>600 && dt<1250) points[15].visibility=.05
          if (dt>=2000) {started=0; window.startSwing=false}
        }
        points[15].x=.4
        points[15].y=y
        return {landmarks:[points]}
      }
    }
  }
}
