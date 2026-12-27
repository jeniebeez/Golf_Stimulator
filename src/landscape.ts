// Static layer of the practice range. All distances passed to ground() are yards.
type Ctx=CanvasRenderingContext2D
export const ground=(yards:number)=>.308+.617/(1+yards/85)

export function paintRange(c:Ctx,w:number,h:number,cx:number,practice:boolean) {
  let seed=37
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const span=Math.max(w,h*.92)
  const x=(n:number)=>cx+span*n
  function gradient(top:number,btm:number,...colors:string[]) {
    const g=c.createLinearGradient(0,top*h,0,btm*h)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  function ellipse(px:number,py:number,rx:number,ry:number,fill:string|CanvasGradient) {
    c.fillStyle=fill
    c.beginPath()
    c.ellipse(px,py,rx,ry,0,0,Math.PI*2)
    c.fill()
  }
  c.fillStyle=gradient(0,.45,'#55b2dc','#a6e0ef','#fff4cc')
  c.fillRect(0,0,w,h)
  const sunX=x(-.157),sunY=h*.238
  const glow=c.createRadialGradient(sunX,sunY,0,sunX,sunY,h*.33)
  glow.addColorStop(0,'#fffddd')
  glow.addColorStop(.2,'#fff4b681')
  glow.addColorStop(1,'#fff7cd00')
  c.fillStyle=glow
  c.fillRect(0,0,w,h)
  ellipse(sunX,sunY,h*.042,h*.042,'#fffeec')
  for(let i=0;i<20;i++) {
    const left=rand()*w,top=(.09+rand()*.23)*h,r=(.009+rand()*.019)*h
    for(let j=0;j<22;j++) {
      const dy=rand()
      ellipse(left+(rand()-.5)*r*7,top+dy*r,r*(1+rand()*2),r*(.1+.48*dy),'#fffef515')
    }
  }
  // Broken ridgelines, increasingly detailed towards the foreground.
  const layers=[['#6fa5b6','#c4dad3'],['#588ba4','#9cc3bd'],['#367d8a','#81aa8a'],['#2b6f69','#528767']]
  layers.forEach(([a,b],layer)=>{
    const line:number[]=[]
    let noise=0
    for(let i=0;i<=w+2;i+=2) {
      const t=(i-cx)/span
      noise=noise*.965+rand()-.5
      const ridge=Math.sin(t*24+layer*6.89)*.022 + Math.sin(t*42+layer*8)*.014 + Math.sin(t*77+layer*2)*.007
      const y=.33+layer*.039-Math.min(.15,Math.abs(t)*.44)+ridge+noise*.0035
      line.push(h*y)
    }
    c.fillStyle=gradient(.2+layer*.055,.46,a,b)
    c.beginPath()
    c.moveTo(0,h*.5)
    line.forEach((y,i)=>c.lineTo(i*2,y))
    c.lineTo(w,h*.5)
    c.fill()
    if (layer<2) {
      for(let i=2;i<line.length-5;i+=4) {
        const size=h*rand()*.067
        c.fillStyle=line[i]>line[i-2]?'#ffeec828':'#3b698115'
        c.beginPath()
        c.moveTo(i*2,line[i])
        c.lineTo(i*2+10,line[i+5])
        c.lineTo(i*2-size*.74,line[i]+size)
        c.fill()
      }
    }
  })
  // Sunlit grass, with a curved fairway cut into the darker rough.
  c.fillStyle=gradient(.44,1,'#a5bd5f','#72a345','#306d35','#103c2c')
  c.fillRect(0,h*.444,w,h*.56)
  for(let row=0;row<3;row++) {
    for(let i=0;i<Math.max(180,w*.55);i++) {
      const px=rand()*w, dist=Math.min(1,Math.abs(px-cx)/span*3.6)
      const py=h*(.449+dist*dist*.09*row/2+rand()*.007)
      const sz=h*(.012+.015*rand()+dist*dist*(.015+.065*row)*(.25+rand()))
      const width=sz*(.11+rand()*.16)
      const color=['#4d805c','#285f47','#124536'][row]
      c.fillStyle=color
      c.fillRect(px-width*.055,py-sz*.2,width*.11,sz*.21)
      for (let j=0;j<5;j++) {
        const by=py-sz*(.57-j*.125), bw=width*(.42+j*.13)
        c.beginPath()
        c.moveTo(px,by-sz*.43)
        c.lineTo(px-bw,by)
        c.lineTo(px+bw,by)
        c.fillStyle=color
        c.fill()
        c.fillStyle='rgba(211,229,112,'+(.08+rand()*.12)+')'
        c.beginPath()
        c.moveTo(px,by-sz*.43)
        c.lineTo(px-bw,by)
        c.lineTo(px-.16*bw,by-sz*.04)
        c.fill()
      }
    }
  }
  c.save()
  c.beginPath()
  c.moveTo(x(-.06),.45*h)
  c.bezierCurveTo(x(-.2),.5*h,x(-.07),.54*h,x(-.255),.66*h)
  c.quadraticCurveTo(x(-.52),.83*h,x(-.58),h)
  c.lineTo(x(.65),h)
  c.bezierCurveTo(x(.37),.72*h,x(.12),.62*h,x(.16),.54*h)
  c.quadraticCurveTo(x(.2),.46*h,x(.06),.45*h)
  c.closePath()
  c.clip()
  c.fillStyle=gradient(.45,1,'#c6d968','#a6cc53','#72b23e','#43913a','#206831')
  c.fillRect(0,.44*h,w,h)
  for(let i=-10;i<11;i+=2) {
    c.fillStyle='#2056221a'
    c.beginPath()
    c.moveTo(x((i-.5)*.006),.44*h)
    c.lineTo(x((i+.5)*.006),.44*h)
    c.lineTo(x((i+.5)*.105),h)
    c.lineTo(x((i-.5)*.105),h)
    c.fill()
  }
  for (let i=0;i<13;i+=2) {
    const y=.45+i*i*.0034
    c.fillStyle='#fcffd614'
    c.fillRect(0,y*h,w,(i*2+1)*.0034*h)
  }
  c.restore()
  for (const [u,v,r] of [[-.178,.526,.057],[.213,.573,.049],[-.285,.633,.077]]) {
    ellipse(x(u),h*v,r*span,h*.015,'#518237')
    ellipse(x(u),h*(v+.003),r*span*.95,h*.011,'#ffe5ab')
    ellipse(x(u+.02),h*(v+.011),r*span*.55,h*.006,'#fff1cf')
  }
  // A little texture in the foreground.
  for (let i=0;i<Math.min(37000,w*h/18);i++) {
    const y=rand(), px=rand()*w,py=h*(.47+y*.53)
    c.fillStyle=i%2===0?'#082b2121':'#ecff992b'
    c.fillRect(px,py,.6+rand()*y*2,.4+rand()*y*2)
  }
  if (practice) {
    const size=Math.max(11,Math.min(w*.035,h*.022,17))
    c.font='bold '+size+'px sans-serif'
    c.textBaseline='middle'
    c.textAlign='center'
    for(let d=250;d>=50;d-=50) {
      const y=ground(d)*h, r=w*(.19+(.28*(250-d)/200))
      c.beginPath()
      c.moveTo(cx-r,y)
      c.lineTo(cx+r,y)
      c.strokeStyle='#ffffeebf'
      c.lineWidth=1.4
      c.stroke()
      c.fillStyle='#123f36d9'
      c.fillRect(cx-r,y-size*.72,size*2.3,size*1.44)
      c.fillStyle='white'
      c.fillText(String(d),cx-r+size*1.15,y)
    }
    return
  }
  const hy=h*.55
  ellipse(cx,hy,.112*span,h*.03,'#79ad44')
  ellipse(cx,hy,.108*span,h*.027,'#badc61')
  ellipse(cx,hy,h*.013,h*.003,'#2b5c30')
  const pole=h*.202
  c.save()
  c.translate(cx,hy)
  c.strokeStyle='#294743'
  c.lineWidth=Math.max(1.5,h*.003)
  c.beginPath(); c.moveTo(0,0); c.lineTo(0,-pole); c.stroke()
  c.setLineDash([pole*.19,pole*.19])
  c.strokeStyle='#fffbe8'
  c.stroke()
  c.translate(0,-pole)
  c.scale(pole/160,pole/160)
  const flag=new Path2D('M0 0 Q20 -6 38 2 T76 6 L62 21 L76 37 Q53 42 36 34 T0 33Z')
  c.fillStyle='#fa5039'; c.fill(flag)
  c.fillStyle='#cf3525'; c.fill(new Path2D('M33 0L39 35L55 39L50 6Z'))
  c.restore()
  for (let i=0;i<3;i++) {
    const bx=x(.088+i*.024),by=h*[.22,.19,.202][i],r=h*(.009+rand()*.006)
    c.strokeStyle='#23474eb0'; c.lineWidth=1.6
    c.beginPath();c.moveTo(bx-r,by-r*.4);c.quadraticCurveTo(bx-r*.3,by-r*.45,bx,by)
    c.quadraticCurveTo(bx+r*.2,by-r*.7,bx+r,by-r*.8);c.stroke()
  }
  drawBall(c,cx,h*.78,Math.min(h*.063,w*.076))
}

function drawBall(c:Ctx,x:number,y:number,r:number) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  const shade=c.createRadialGradient(0,0,.1,0,0,1.6)
  shade.addColorStop(0,'#0a3219dd')
  shade.addColorStop(1,'#0a321900')
  c.save();c.translate(.6,1.52);c.scale(1,.17)
  c.fillStyle=shade;c.fillRect(-2,-2,4,4);c.restore()
  const tee=c.createLinearGradient(-.15,0,.15,0)
  tee.addColorStop(0,'#ffeda9');tee.addColorStop(.6,'#ed992b');tee.addColorStop(1,'#bc541b')
  c.fillStyle=tee;c.fill(new Path2D('M-.39 .88 Q-.12 1.12 -.08 1.56 H.08 Q.12 1.12 .39 .88Z'))
  const surface=c.createRadialGradient(-.42,-.6,.08,-.28,-.38,1.48)
  surface.addColorStop(0,'white');surface.addColorStop(.42,'#fdfefd')
  surface.addColorStop(.75,'#c5d6d9');surface.addColorStop(.92,'#879ba3');surface.addColorStop(1,'#b7c3ad')
  c.beginPath();c.arc(0,0,1,0,2*Math.PI);c.fillStyle=surface;c.fill()
  c.clip()
  for(let j=-8;j<=8;j++) {
    const a=j*.178
    for(let i=-10;i<=10;i++) {
      const b=(i+.5*(j%2))*.205/Math.cos(a)
      if (Math.abs(b)>1.57) continue
      const px=Math.cos(a)*Math.sin(b),py=Math.sin(a)
      const z=Math.cos(a)*Math.cos(b)
      c.save();c.translate(px,py)
      c.rotate(Math.atan2(py,px));c.scale(z,1)
      c.beginPath();c.arc(0,0,.08,0,Math.PI*2)
      c.fillStyle='rgba(64,99,111,'+(.095+.055*(px+py))+')'
      c.fill();c.strokeStyle='#ffffff60';c.lineWidth=.012;c.stroke()
      c.restore()
    }
  }
  c.restore()
}
