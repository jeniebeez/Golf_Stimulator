import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera, Check, ChevronRight, CircleHelp, CirclePlay,
  Info, LockKeyhole, RotateCcw, ScanLine, ShieldCheck, Volume2, VolumeX, X } from 'lucide-react'
import { ClubArt } from './ClubArt'
import { Range } from './Range'
import { clubs, simulate, type Club, type Shot, type Side, type Swing } from './physics'
import { SwingDetector, type Reading } from './swing'
import { PracticeAudio } from './audio'
import { openCamera } from './camera'

type Mode='home'|'camera'|'demo'
type Modal='help'|'safety'
const powers=[
  {name:'輕揮',speed:3,hipOffset:-.045,lowOffset:-.012},
  {name:'標準揮桿',speed:6.3,hipOffset:0,lowOffset:0},
  {name:'全力揮',speed:8.6,hipOffset:.049,lowOffset:.018}
]
const sides={right:'右打', left:'左打'} as const
const audio=new PracticeAudio()

function SetupDialog({which,close,start}:{which:Modal,close:()=>void,start:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{dialog.current?.showModal()},[])
  const safety=which==='safety'
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={close} onClick={e=>{
    if (e.target===dialog.current) close()
  }}>
    <div className="dialog-content">
      <button className="circle close" aria-label="關閉" onClick={close}><X/></button>
      {safety?<ShieldCheck className="emblem"/>:<Info className="emblem"/>}
      <h2 id="dialog-title">{safety?'確認揮桿空間':'如何練習'}</h2>
      {safety?<><p>請確認身前、身後和頭頂有足夠空間，揮桿範圍內沒有人、寵物或障礙物。</p>
        <p>只做空揮，請勿放置實體球。若空間不足，請改用示範模式。</p>
        <small className="flex items-center gap-2"><LockKeyhole size={16}/>影像只在你的裝置上處理，不錄影、不上傳。</small></>:
        <><ol>
          <li>選擇球桿與慣用側，確認空間安全並允許相機。</li>
          <li>手機直立擺在正前方約 2–2.5 公尺，讓全身入鏡。雙手握桿，停在球點上方。</li>
          <li>保持靜止約 1.2 秒，看到綠燈或聽到提示音後空揮。球路結束會自動就緒。</li>
        </ol><p>碼數與方向來自姿態模擬，適合比較揮桿節奏。也可先用示範模式體驗。</p></>}
      <button className="primary" onClick={safety?start:close}>{safety?'已確認安全，開啟相機':'知道了'}<ChevronRight/></button>
    </div>
  </dialog>
}

function Guide({reading}:{reading:Reading}) {
  const locked=reading.phase!=='SETUP'
  return <div className={'guide '+(locked?'locked':'')}>
    <div className="framing"><svg className="silhouette" viewBox="0 0 300 600" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="9 6">
        <ellipse cx="150" cy="72" rx="38" ry="50"/>
        <path d="M126 115 Q70 122 66 152 L47 310 Q45 340 70 325 L100 209 L103 272 Q90 308 88 366 L62 546 L44 564 Q39 576 64 576 L90 574 L119 452 L150 346 L181 452 L210 574 L236 576 Q261 576 256 564 L238 546 L212 366 Q210 308 197 272 L200 209 L230 325 Q255 340 253 310 L234 152 Q230 122 174 115"/>
      </g>
    </svg>
    <div className="virtual-ball"/></div>
    <div className="hint" role="status"><span/>{reading.hint}
      {reading.progress!=null&&<i style={{width:reading.progress*100+'%'}}/>}
    </div>
  </div>
}

export function App() {
  const [mode,setMode]=useState<Mode>('home')
  const [modal,setModal]=useState<Modal>()
  const [club,setClub]=useState<Club>('iron')
  const [side,setSide]=useState<Side>('right')
  const [muted,setMuted]=useState(false)
  const [shot,setShot]=useState<Shot>()
  const [loading,setLoading]=useState('')
  const [error,setError]=useState('')
  const [fps,setFps]=useState(0)
  const [reading,setReading]=useState<Reading>({phase:'SETUP',hint:'請讓全身入鏡'})
  const [retry,setRetry]=useState(0)
  const [power,setPower]=useState(1)
  const [impact,setImpact]=useState(false)
  const video=useRef<HTMLVideoElement>(null)
  const busy=useRef(false)
  const timers=useRef<number[]>([])
  const home=mode==='home',demo=mode==='demo'

  function clearPlayback() {
    timers.current.forEach(window.clearTimeout)
    timers.current=[]
    busy.current=false
    audio.stop()
    setShot(undefined)
    setImpact(false)
  }
  function fire(swing:Swing,reset:()=>void) {
    if (busy.current) return
    busy.current=true
    audio.cue('hit')
    const result=simulate(club,swing)
    setImpact(true)
    timers.current=[
      window.setTimeout(()=>{
        setImpact(false)
        setShot(result)
      },200),
      window.setTimeout(()=>{if (!document.hidden) audio.announce(result.yards+' 碼，'+result.direction)},2200),
      window.setTimeout(()=>{ clearPlayback();reset() },5000)
    ]
  }

  useEffect(()=>{
    if (mode!=='camera') return
    const detector=new SwingDetector(side)
    let start=0, count=0
    let last:Reading=detector.reset()
    const reset=()=>{
      last=detector.reset()
      setReading(last)
      setFps(0)
      count=0
      start=0
    }
    reset()
    const el=video.current!
    const alignGuide=()=>{
      if (!el.videoWidth || !el.videoHeight) return
      const ratio=Math.min(el.clientWidth/el.videoWidth,el.clientHeight/el.videoHeight)
      const style=el.parentElement!.style
      style.setProperty('--frame-width',el.videoWidth*ratio+'px')
      style.setProperty('--frame-height',el.videoHeight*ratio+'px')
    }
    const resize=new ResizeObserver(alignGuide)
    resize.observe(el)
    el.addEventListener('resize',alignGuide)
    const close=openCamera(el,{
      status:s=>{start=0;setLoading(s)},
      failed:msg=>{clearPlayback();setError(msg);setLoading('')},
      paused:()=>busy.current,
      reset,
      frame(f) {
        if (!start) start=f.time
        count++
        if (f.time-start>=1000) {
          setFps(Math.round(count*1000/(f.time-start)))
          start=f.time
          count=0
        }
        const current=detector.update(f)
        if (last.phase!==current.phase && current.phase==='READY') audio.cue('ready')
        if (current.swing) fire(current.swing,reset)
        if (last.hint!==current.hint || last.phase!==current.phase || last.progress!==current.progress)
          setReading(current)
        last=current
      }
    })
    return ()=>{
      resize.disconnect()
      el.removeEventListener('resize',alignGuide)
      close()
    }
  },[mode,retry,club,side])

  function enter(next:Mode) {
    clearPlayback()
    setModal(undefined)
    setError('')
    setLoading('')
    if (next!=='home') audio.unlock()
    setMode(next)
  }
  function toggleSound() {
    audio.muted=!audio.muted
    setMuted(audio.muted)
    if (audio.muted) audio.stop()
    else { audio.unlock();audio.cue('ready') }
  }
  return <main className={home?'home':'practice'}>
    {(home||demo||shot)&&<Range shot={shot} home={home}/>}
    {mode==='camera'&&<div className={'camera-view '+(shot?'conceal':'')}>
      <video playsInline muted autoPlay ref={video}/>
      {!loading && !error && <Guide reading={reading}/>}
      {loading&&<p className="loading"><ScanLine/>{loading}</p>}
      {error&&<div className="problem">
        <Camera size={36}/><h2>相機未就緒</h2><p>{error}</p>
        <button className="primary" onClick={()=>{setError('');setRetry(retry+1);audio.unlock()}}><RotateCcw/>重試</button>
        <button className="secondary" onClick={()=>enter('demo')}><CirclePlay/>體驗示範</button>
      </div>}
    </div>}
    <header className="flex items-center justify-between">
      {home?<div className="wordmark"><img src={import.meta.env.BASE_URL+'mark.svg'} alt=""/>AirGolf</div>:
        <button className="circle" aria-label="結束練習" onClick={()=>enter('home')}><ArrowLeft/></button>}
      {!home&&!shot&&<div className="session">{demo?'示範模式':clubs[club].label+' · '+sides[side]}{!demo&&fps>0&&<small>{fps} FPS</small>}</div>}
      <div className="flex gap-2">
        <button className="circle" aria-label={muted?'開啟音效':'關閉音效'} onClick={toggleSound}>{muted?<VolumeX/>:<Volume2/>}</button>
        {home&&<button className="circle" aria-label="如何練習" onClick={()=>setModal('help')}><CircleHelp/></button>}
      </div>
    </header>
    {home&&<section className="panel">
      <div className="kicker"><i/> DRIVING RANGE</div>
      <h1>空揮練習場</h1>
      <fieldset><legend>選擇球桿</legend>
        <div className="clubs grid grid-cols-3">
          {(Object.keys(clubs) as Club[]).map(key=><button key={key} aria-pressed={key===club} onClick={()=>setClub(key)}>
            {key===club&&<Check className="check" size={17} strokeWidth={3}/>}
            <ClubArt club={key}/><strong>{clubs[key].label}</strong><span>{clubs[key].name}</span>
          </button>)}
        </div>
      </fieldset>
      <fieldset className="hand"><legend>慣用側</legend>
        <div className="flex">{(['right','left'] as const).map(key=><button key={key} aria-pressed={side===key} onClick={()=>setSide(key)}>
          {key===side&&<Check size={17} strokeWidth={2.6}/>}{sides[key]}</button>)}</div>
      </fieldset>
      <button className="primary" onClick={()=>setModal('safety')}><Camera/>開始練習<ArrowRight className="arrow"/></button>
      <button className="secondary" onClick={()=>enter('demo')}><CirclePlay/>體驗示範<span>免相機</span></button>
    </section>}
    {demo&&!shot&&<section className="demo-panel panel">
      <div className="flex justify-between items-center"><h2>選擇揮桿力道</h2><span>{clubs[club].name}</span></div>
      <div className="powers flex gap-2">{powers.map((p,i)=><button key={i} onClick={()=>setPower(i)} aria-pressed={i===power}>{p.name}</button>)}</div>
      <button className="primary" disabled={impact} onClick={()=>fire({...powers[power],side},()=>{})}>模擬擊球<ArrowRight/></button>
    </section>}
    {shot&&<section className="result" role="status">
      <span>{demo?'示範':'模擬'} · {clubs[club].label}</span>
      <div><strong>{shot.yards}</strong> 碼</div><b>{shot.direction}</b>
    </section>}
    {modal&&<SetupDialog which={modal} close={()=>setModal(undefined)} start={()=>enter('camera')}/>}
  </main>
}
