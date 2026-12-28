import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera, Check, ChevronRight, CircleHelp, CirclePlay,
  Info, LockKeyhole, RotateCcw, RotateCw, ScanLine, ShieldCheck, Volume2, VolumeX, X } from 'lucide-react'
import { ClubArt } from './ClubArt'
import { Range } from './Range'
import { contactMs, resetMs } from './golfer'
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

function SetupDialog({which,close,start,side}:{which:Modal,close:()=>void,start:()=>void,side:Side}) {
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
        <p className="stance-note">手機直立放在目標方向，距離約 2–2.5 公尺。側身站好，{side==='right'?'左':'右'}肩朝手機，低頭看假想球。</p>
        <small className="flex items-center gap-2"><LockKeyhole size={16}/>影像只在你的裝置上處理，不錄影、不上傳。</small></>:
        <><ol>
          <li>選擇球桿與慣用側，確認空間安全並允許相機。</li>
          <li>把手機直立放在假想球的飛行方向，距離約 2–2.5 公尺。側身面向假想球，右打左肩朝手機，左打右肩朝手機。</li>
          <li>參考紅色球桿，把桿頭對準虛擬白球，握桿靜止 1.2 秒。綠燈亮起後自然上桿，手腕高過腰部，再快速下揮通過原本握桿的高度。</li>
        </ol><p>碼數與方向來自姿態模擬，適合比較揮桿節奏。若人像側倒，按右上角旋轉鍵。</p></>}
      <button className="primary" onClick={safety?start:close}>{safety?'已確認安全，開啟相機':'知道了'}<ChevronRight/></button>
    </div>
  </dialog>
}

function ClubGuide({guide,side}:{guide:NonNullable<Reading['guide']>,side:Side}) {
  const {width,height,x,y,ballX,ballY}=guide
  const sign=side==='right'?1:-1
  const end=ballX-24*sign
  const shaft='M'+x+' '+y+' L'+end+' '+ballY
  return <svg className="club-guide" viewBox={`0 0 ${width} ${height}`} aria-hidden="true"
    fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={shaft} stroke="white" strokeWidth="9"/>
    <path d={shaft} stroke="#ff273b" strokeWidth="5"/>
    <path d={shaft} pathLength="100" strokeDasharray="18 82" stroke="#c91029" strokeWidth="11"/>
    <circle cx={x} cy={y} r="12" stroke="white" strokeWidth="3"/>
    <g transform={`translate(${end} ${ballY}) scale(${sign} 1)`}>
      <path d="M-5 -7 Q-3 -10 2 -6 L10 -9 Q14 -9 14 -5 L14 6 Q5 10 -2 6 Z" fill="#ff273b" stroke="white" strokeWidth="2"/>
      <path d="M3 -2 L10 -4 M4 2 L10 1" stroke="#ab1429" strokeWidth="2"/>
    </g>
    <circle cx={ballX} cy={ballY} r="9" fill="white" stroke="#103c32" strokeWidth="2"/>
  </svg>
}

function Guide({reading,side}:{reading:Reading,side:Side}) {
  const locked=reading.phase!=='SETUP'
  const stance=side==='right'?'左肩朝手機':'右肩朝手機'
  const cues:Record<string,string>={
    '全身入鏡':stance+'，側身站好',
    '站進框內':'讓頭到腳都在畫面內',
    '雙手握桿':'依紅桿位置，桿頭對準白球',
    '放低雙手':'像準備擊球一樣握桿',
    '保持不動':'等綠燈亮起再上桿',
    '請上桿':'手腕抬高超過腰部',
    '向下揮桿':'快速揮過原本的握桿位置',
    '擊球！':'',
    '重新對位':'追蹤中斷，請回到預備姿勢',
    '請重新握桿':'下揮時請快速通過擊球區',
  }
  return <div className={'guide '+(locked?'locked':'')}>
    <div className={'framing '+side}>
      {!locked&&<svg className="silhouette" viewBox="0 0 320 560" aria-hidden="true">
        <g stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
          fill="#092d2526" strokeDasharray="11 7">
          <path d="M165 99 Q153 82 162 60 Q171 37 199 40 Q233 43 231 76 L238 88 L228 92 Q226 118 206 114 L187 108"/>
          <path d="M163 93 Q131 98 104 151 L64 232 Q48 261 64 289 L116 375 L91 508 L82 531 L155 531 Q167 519 130 506 L160 376 L125 268 L150 195 L172 173 L194 122 L183 107"/>
          <path d="M140 135 Q140 190 160 221 L179 291 Q193 316 205 295 L194 213 L183 148 Q178 121 156 130"/>
          <path d="M66 280 Q85 267 125 268 M119 385 L98 505 M92 511 L132 511"/>
        </g>
      </svg>}
      {reading.guide&&<ClubGuide guide={reading.guide} side={side}/>}
    </div>
    <div className="hint" role="status">
      <strong><span/>{reading.hint}</strong>
      {reading.hint!=='擊球！'&&<small>{cues[reading.hint]??'回到原本的握桿位置'}</small>}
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
  const [reading,setReading]=useState<Reading>({phase:'SETUP',hint:'全身入鏡'})
  const [retry,setRetry]=useState(0)
  const [power,setPower]=useState(1)
  const [replay,setReplay]=useState(false)
  const video=useRef<HTMLVideoElement>(null)
  const rotation=useRef(0)
  const busy=useRef(false)
  const timers=useRef<number[]>([])
  const home=mode==='home',demo=mode==='demo'

  function clearPlayback() {
    timers.current.forEach(window.clearTimeout)
    timers.current=[]
    busy.current=false
    audio.stop()
    setShot(undefined)
    setReplay(false)
  }
  function fire(swing:Swing,reset:()=>void) {
    if (busy.current) return
    busy.current=true
    audio.cue('hit')
    const result=simulate(club,swing)
    setShot(result)
    setReplay(true)
    timers.current=[
      window.setTimeout(()=>setReplay(false),contactMs+500),
      window.setTimeout(()=>{if (!document.hidden) audio.announce(result.yards+' 碼，'+result.direction)},contactMs+1800),
      window.setTimeout(()=>{ clearPlayback();reset() },resetMs)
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
    const close=openCamera(el,{
      status:s=>{start=0;setLoading(s)},
      failed:msg=>{clearPlayback();setError(msg);setLoading('')},
      paused:()=>busy.current,
      rotation:()=>rotation.current,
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
        const a=last.guide,b=current.guide
        const moved=a && b && (Math.abs(a.x-b.x)>3 || Math.abs(a.y-b.y)>3 ||
          Math.abs(a.ballX-b.ballX)>3 || Math.abs(a.ballY-b.ballY)>3)
        if (last.hint!==current.hint || last.phase!==current.phase || last.progress!==current.progress || moved) {
          setReading(current)
          last=current
        }
      }
    })
    return close
  },[mode,retry,club,side])

  function enter(next:Mode) {
    clearPlayback()
    setModal(undefined)
    setError('')
    setLoading('')
    if (next!=='home') audio.unlock()
    if (next==='camera') rotation.current=0
    setMode(next)
  }
  function toggleSound() {
    audio.muted=!audio.muted
    setMuted(audio.muted)
    if (audio.muted) audio.stop()
    else { audio.unlock();audio.cue('ready') }
  }
  return <main className={home?'home':'practice'}>
    {(home||demo||shot)&&<Range shot={shot} home={home} side={side} replay={replay}/>}
    {mode==='camera'&&<div className={'camera-view '+(shot?'conceal':'')}>
      <div className="viewfinder"><video playsInline muted autoPlay ref={video}/></div>
      {!loading && !error && <Guide reading={reading} side={side}/>}
      {loading&&<p className="loading"><ScanLine/>{loading}</p>}
      {error&&<div className="problem">
        <Camera size={36}/><h2>相機未就緒</h2><p>{error}</p>
        <button className="primary" onClick={()=>{setError('');setRetry(retry+1);audio.unlock()}}><RotateCcw/>重試</button>
        <button className="secondary" onClick={()=>enter('demo')}><CirclePlay/>體驗示範</button>
      </div>}
    </div>}
    <header className="flex items-center justify-between">
      {home?<div className="wordmark"><img src={import.meta.env.BASE_URL+'mark.svg'} alt=""/>Gold Stimulator</div>:
        <button className="circle" aria-label="結束練習" onClick={()=>enter('home')}><ArrowLeft/></button>}
      {!home&&!shot&&<div className="session">{demo?'示範模式':clubs[club].label+' · '+sides[side]}{!demo&&fps>0&&<small>{fps} FPS</small>}</div>}
      <div className="flex gap-2">
        {mode==='camera'&&!shot&&!error&&!loading&&
          <button className="circle" aria-label="旋轉畫面" title="旋轉畫面" onClick={()=>{rotation.current=(rotation.current+1)%4}}><RotateCw/></button>}
        <button className="circle" aria-label={muted?'開啟音效':'關閉音效'} onClick={toggleSound}>{muted?<VolumeX/>:<Volume2/>}</button>
        {home&&<button className="circle" aria-label="如何練習" onClick={()=>setModal('help')}><CircleHelp/></button>}
      </div>
    </header>
    {home&&<section className="panel">
      <div className="kicker"><i/> DRIVING RANGE</div>
      <h1>高爾夫球模擬器</h1>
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
      <button className="primary" onClick={()=>fire({...powers[power],side},()=>{})}>模擬擊球<ArrowRight/></button>
    </section>}
    {shot&&!replay&&<section className="result" role="status">
      <span>{demo?'示範':'模擬'} · {clubs[club].label}</span>
      <div><strong>{shot.yards}</strong> 碼</div><b>{shot.direction}</b>
    </section>}
    {modal&&<SetupDialog which={modal} side={side} close={()=>setModal(undefined)} start={()=>enter('camera')}/>}
  </main>
}
