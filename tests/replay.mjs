// Browser test fixture. Only intercepted at the network boundary in local tests.
export const FilesetResolver={forVisionTasks:async()=>({})}
let frame=0
export const PoseLandmarker={
  async createFromOptions(){
    return {
      close(){},
      detectForVideo(video) {
        const points=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}))
        points[0].y=.11
        for(const id of [11,12]) points[id].y=.26
        for(const id of [27,28]) points[id].y=.92
        let dx=0, y=.61
        if(window.startSwing){
          ;[dx,y]=[[-.2,.32],[-.25,.24],[-.12,.43],[-.066,.56],[.09,.62]][frame++]
          if(frame===5) {frame=0;window.startSwing=false}
        }
        for(const id of [15,16]){
          points[id].x=.5+dx*video.videoHeight/video.videoWidth
          points[id].y=y
        }
        return {landmarks:[points]}
      }
    }
  }
}
