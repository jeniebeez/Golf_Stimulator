// Generate the short transient before the first shot so impact only starts a buffer.
export class PracticeAudio {
  private ctx?:AudioContext
  private hit?:AudioBuffer
  muted=false

  unlock() {
    try {
      const ctx=this.ctx??=new AudioContext({latencyHint:'interactive'})
      void ctx.resume().catch(()=>{})
      if (this.hit) return
      const rate=ctx.sampleRate
      const hit=this.hit=ctx.createBuffer(1,Math.round(rate*.4),rate)
      const data=hit.getChannelData(0)
      for (let i=0;i<data.length;i++) {
        const t=i/rate
        const click=(Math.random()*2-1)*.72*Math.exp(-t*130)
        const body=.42*Math.sin(2*Math.PI*720*t)*Math.exp(-t*55)
        const ring=.21*Math.sin(2*Math.PI*2470*t)*Math.exp(-t*22)
        data[i]=Math.tanh(click+body+ring)
      }
    } catch { /* Keep visual feedback on devices without Web Audio. */ }
  }
  cue(kind:'ready'|'hit') {
    const ctx=this.ctx
    if (!ctx || this.muted) return
    if (kind==='hit' && this.hit) {
      const source=ctx.createBufferSource()
      source.buffer=this.hit
      source.connect(ctx.destination)
      source.start()
    } else {
      const tone=ctx.createOscillator(), gain=ctx.createGain()
      tone.frequency.value=990
      tone.connect(gain).connect(ctx.destination)
      gain.gain.setValueAtTime(.18,ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.35)
      tone.start()
      tone.stop(ctx.currentTime+.36)
    }
  }
  announce(text:string) {
    if (this.muted || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return
    this.stop()
    const u=new SpeechSynthesisUtterance(text)
    u.lang='zh-TW'
    const local=window.speechSynthesis.getVoices().find(v=>v.localService && v.lang==='zh-TW')
    if (local) u.voice=local
    window.speechSynthesis.speak(u)
  }
  stop() { window.speechSynthesis?.cancel() }
}
