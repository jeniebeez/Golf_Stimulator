import type { Club } from './physics'

export function ClubArt({club}:{club:Club}) {
  const wood=club==='driver', wedge=club==='pw'
  const metal=club+'-metal',dark=club+'-dark'
  return <svg className="club-art" viewBox="0 0 116 82" aria-hidden="true">
    <defs>
      <linearGradient id={metal} x1="0" x2=".85" y1="0" y2=".45">
        <stop stopColor="#708388"/><stop offset=".26" stopColor="#fff"/><stop offset=".48" stopColor="#aebdc2"/>
        <stop offset=".68" stopColor="#536970"/><stop offset=".91" stopColor="#dae6eb"/><stop offset="1" stopColor="#f7faf9"/>
      </linearGradient>
      <linearGradient id={dark} x1=".4" y1="0" x2=".6" y2="1">
        <stop stopColor="#728388"/><stop offset=".3" stopColor="#26363e"/><stop offset=".74" stopColor="#0c171f"/><stop offset="1" stopColor="#47575c"/>
      </linearGradient>
    </defs>
    <ellipse cx="58" cy="73" rx="35" ry="3" fill="#041511" opacity=".32"/>
    <g transform={wedge?'translate(5 1) rotate(-11 56 60)':undefined}>
      <path d="M-4 -19 L7 -18 L40 45 L33 49Z" fill={'url(#'+metal+')'} />
      <path d="M15 12L22 9L34 32L27 36Z" fill={'url(#'+dark+')'}/>
      <path d="M17 16L24 13" stroke="#cbf75c" strokeWidth="2"/>
      {wood?<g>
        <path d="M24 32L32 28L42 38Q71 20 91 34Q105 44 94 62Q87 74 54 71Q32 70 27 54Z" fill={'url(#'+dark+')'} stroke="#84979e" />
        <path d="M31 48Q37 53 68 45Q85 41 97 43Q92 58 79 65Q52 73 38 61Z" fill="#08171e" stroke="#44545e" />
        <path d="M33 52L51 59L72 55L87 47L72 59L52 63Z" fill="#b8ec43"/>
        <path d="M41 39Q72 23 89 35Q67 30 41 43" fill="#ddecf5" opacity=".58"/>
        <path d="M34 62Q60 81 91 64Q81 75 53 73Q42 72 34 62" fill={'url(#'+metal+')'}/>
      </g>:<g>
        <path d={wedge?'M24 30L32 26L44 46Q54 48 68 27Q83 13 92 32Q99 54 89 61Q73 71 43 69Q34 69 30 51Z':'M24 30L32 26L43 44L84 27Q92 25 94 33L97 57Q97 64 88 66L42 69Q35 70 31 52Z'} fill={'url(#'+metal+')'} stroke="#e1e9ec" strokeWidth="1.4"/>
        {wedge?<g transform="rotate(-13 61 54)">{Array.from({length:9},(_,i)=><path key={i} d={`M${i<4?69-4*i:48} ${36+i*3.1}H87`} stroke="#53646b" strokeWidth="1.5"/>)}</g>:
        <g>
          <path d="M42 49L89 32L91 54L45 60Z" fill={'url(#'+dark+')'} />
          <path d="M47 51L85 39L87 49L69 48L57 55Z" fill="#a5b6b9"/>
          <path d="M50 62L92 56" stroke="#f7ffff" strokeWidth="2"/>
        </g>}
      </g>}
    </g>
  </svg>
}
