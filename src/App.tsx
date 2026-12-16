import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

const paths: Record<string, string> = {
  wave:'M2 12h3l3-7 4 14 4-13 3 6h3', arrow:'M4 12h15m-6-6 6 6-6 6', back:'M20 12H5m6-6-6 6 6 6', down:'M12 4v15m-6-6 6 6 6-6', head:'M3 14v-2a9 9 0 0 1 18 0v2M3 14v3a2 2 0 0 0 2 2h2v-7H5a2 2 0 0 0-2 2Zm18 0v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2Z', note:'M9 18V5l11-2v13M9 9l11-2M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0Zm11-2a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z', interval:'M4 16v4h4m12-12V4h-4M4 20l6-6m4-4 6-6', chord:'m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5', progression:'M3 18h4l4-6h4l5-6m-5 0h5v5', target:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-5 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z', play:'m9 5 11 7-11 7Z', pause:'M9 5v14m6-14v14', replay:'M4 11a8 8 0 1 1 1 6M4 5v6h6', home:'m3 11 9-8 9 8v9h-6v-6H9v6H3Z', chart:'M4 4v16h16M8 15l4-4 3 2 5-6', settings:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6', moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z', sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2m12-7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z', check:'m5 12 4 4L19 6', close:'m6 6 12 12M18 6 6 18', bulb:'M9 18h6m-5 3h4M9 15c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7Z', lock:'M6 10h12v10H6Zm2 0V7a4 4 0 1 1 8 0v3', clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2', fire:'M12 22c-6 0-8-4-7-8 .5-2 2-3 3-5 0 3 2 3 2 3 2-3 3-6 2-10 5 4 8 9 7 14-.5 4-3 6-7 6Z', keyboard:'M3 5h18v14H3Zm6 0v14m6-14v14M7 5v7h4V5m2 0v7h4V5', menu:'M4 6h16M4 12h16M4 18h16',
}
function Icon({name, size=20, className=''}:{name:string;size?:number;className?:string}) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill={name==='play'?'currentColor':'none'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.wave}/></svg>
}
const wrap='mx-auto w-full max-w-[1336px] px-6 sm:px-10 xl:px-14'
const subtle='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition hover:bg-wash'
const primary='inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg bg-brand px-5 text-sm font-semibold text-white transition hover:bg-[#3926cd] active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-55'
const secondary='inline-flex min-h-12 items-center justify-center gap-2.5 rounded-lg border border-line bg-panel px-5 text-sm font-semibold transition hover:bg-wash active:scale-[.98]'
const eyebrow='text-sm font-semibold uppercase tracking-[.15em] text-accent'
const heading='text-[clamp(2rem,4.4vw,3.15rem)] leading-[1.07] font-semibold tracking-[-.065em]'
const field='mt-2 min-h-12 w-full rounded-lg border border-line bg-paper px-4 text-sm text-ink'
const notes=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
const features=[
  {name:'Notes', icon:'note', desc:'Find your bearings in any key.', id:'notes'},
  {name:'Intervals', icon:'interval', desc:'Hear the space between notes.', id:'intervals'},
  {name:'Chords', icon:'chord', desc:'Recognize the color of a chord.', id:'chords'},
  {name:'Progressions', icon:'progression', desc:'Follow where the harmony goes.', id:'progressions'},
  {name:'Absolute Pitch', icon:'target', desc:'Name a note without a reference.', id:'absolute'},
]
const tracks=[{...features[0],name:'Notes in a Key'}, {name:'Octaves',icon:'keyboard',desc:'Locate a pitch in its register.',id:'octaves'}, ...features.slice(1), {name:'Fine Pitch',icon:'wave',desc:'Hear the smallest differences in tuning.',id:'fine'}]
const instruments=['Grand Piano','Electric Piano','Acoustic Guitar','Nylon Guitar','Clean Electric Guitar']
type Result={id:string;given:string;correct:string;seconds:number;day:string}
type Question={prompt:string;options:string[];correct:string;tones:number[][];hint:string;answerTone?:number}
const getDay=(d=new Date())=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`

function Logo({onClick}:{onClick:()=>void}) {
  return <button onClick={onClick} aria-label="Aural home" className="inline-flex min-h-11 items-center gap-2.5 text-[25px] leading-none font-bold tracking-[-.065em]"><span className="grid size-9 place-items-center rounded-[10px] bg-brand text-white"><Icon name="wave" size={23}/></span>aural<span className="-ml-2 text-accent">.</span></button>
}
function Wave({active=false, hero=false}:{active?:boolean;hero?:boolean}) {
  if(!hero) return <div aria-hidden="true" className="flex h-20 items-center justify-center gap-[4px] overflow-hidden">{Array.from({length:49},(_,i)=><span key={i} className="w-[4px] shrink rounded-full bg-current" style={{height:5+Math.abs(Math.sin(i*1.5))*(12+48*Math.exp(-((i-24)**2)/145)),opacity:.35+Math.abs(Math.cos(i))*.6,animation:active?`signal ${.38+(i%8)*.1}s ease-in-out ${i*-.03}s infinite`:undefined}}/>)}</div>
  return <svg viewBox="0 0 600 460" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
    <defs>
      <linearGradient id="violet" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#221180"/><stop offset=".55" stopColor="#3922c3"/><stop offset="1" stopColor="#3113a1"/></linearGradient>
      <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="#c5baff" strokeOpacity=".14" strokeWidth="1"/></pattern>
      <radialGradient id="glow"><stop stopColor="#795bff" stopOpacity=".9"/><stop offset="1" stopColor="#6437ff" stopOpacity="0"/></radialGradient>
      <linearGradient id="waveTint"><stop stopColor="#8b6bff" stopOpacity=".3"/><stop offset=".47" stopColor="#e0d1ff"/><stop offset=".78" stopColor="#b69bff"/><stop offset="1" stopColor="#a185ff" stopOpacity=".55"/></linearGradient>
    </defs>
    <rect width="600" height="460" fill="url(#violet)"/><ellipse cx="310" cy="217" rx="340" ry="220" fill="url(#glow)"/><rect width="600" height="460" fill="url(#grid)"/>
    {[58,85,112,140,167,194].map(r=><circle key={r} cx="315" cy="212" r={r} fill="none" stroke="#c7afff" strokeOpacity=".18" strokeDasharray={r===112?'3 5':undefined}/>)}
    <path d="M0 212h600M315 43v321" stroke="#dbcdff" strokeOpacity=".25" strokeDasharray="4 5"/>
    <g style={{transformOrigin:'315px 212px',animation:active?'signal .85s ease-in-out infinite':undefined}}>
      {Array.from({length:33},(_,i)=>{
        const d=Array.from({length:149},(_,j)=>{const x=j*4.2-12;const env=22+69*Math.exp(-((x-320)**2)/13000)+27*Math.exp(-((x-515)**2)/4900);const y=212+Math.sin(x*.023+i*.103)*(env*(.28+i*.026))+Math.sin(x*.046+i*.12)*env*.34;return `${j?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`}).join(' ')
        return <path key={i} d={d} fill="none" stroke="url(#waveTint)" strokeWidth={i%8===0?1.2:.72} opacity={.27+i*.017}/>
      })}
      {Array.from({length:95},(_,i)=>{const x=i*6.5;const h=(5+Math.abs(Math.sin(i*1.73))*42)*(.32+.68*Math.exp(-((x-310)**2)/22000));return <path key={i} d={`M${x} ${212-h}v${h*2}`} stroke="#d8c8ff" strokeWidth="1.1" opacity={.24+(i%5)*.07}/>})}
    </g>
    {[[100,212],[315,127],[453,212],[510,318]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="5" stroke="#dfd2ff" fill="#6242dd"/><circle cx={x} cy={y} r="1.5" fill="#fff"/></g>)}
  </svg>
}

function Piano({selected='', onNote, decorative=false}:{selected?:string;onNote?:(n:string)=>void;decorative?:boolean}) {
  const whites=decorative?['C','D','E','F','G','A','B','C','D','E','F','G','A','B']:['C','D','E','F','G','A','B']
  const blacks:Record<string,string>={C:'C♯',D:'D♯',F:'F♯',G:'G♯',A:'A♯'}
  return <div className={`relative flex ${decorative?'h-12 gap-[2px]':'h-24 gap-0.5 rounded-lg bg-[#26233e] p-0.5'}`} aria-hidden={decorative||undefined}>
    {whites.map((n,i)=><div key={i} className="relative min-w-0 flex-1">
      {decorative?<div className={`h-full rounded-b-[3px] ${i===7?'bg-[#9e87ff]':'bg-[#f0edff]'}`}/>:<button aria-pressed={selected===n} onClick={()=>onNote?.(n)} className={`flex h-full w-full items-end justify-center rounded-b-md pb-2 text-sm font-semibold text-[#191529] ${selected===n?'bg-[#b5a5ff]':'bg-white hover:bg-[#e8e1ff]'}`}>{n}</button>}
      {blacks[n]&&(decorative?<span className="absolute top-0 -right-[32%] z-10 h-[63%] w-[58%] rounded-b-[2px] bg-[#231655]"/>:<button aria-label={blacks[n]} aria-pressed={selected===blacks[n]} onClick={()=>onNote?.(blacks[n])} className={`absolute top-0 -right-[32%] z-10 h-[64%] w-[60%] rounded-b-md text-white ${selected===blacks[n]?'bg-brand':'bg-[#26233e] hover:bg-[#493a75]'}`}/>)}
    </div>)}
  </div>
}

let audio: AudioContext|undefined
async function sound(sequence:number[][],instrument:string,tempo:number,volume:number) {
  audio ||= new AudioContext()
  if(audio.state==='suspended') await audio.resume()
  const ctx=audio
  const spacing=.69*100/tempo
  const start=ctx.currentTime+.035
  sequence.forEach((group,i)=>group.forEach((m,j)=>{
    const t=start+i*spacing+(instrument.includes('Guitar')?j*.022:0), freq=440*2**((m-69)/12)
    const partials=instrument==='Electric Piano'?[1,.35,.08]:instrument.includes('Guitar')?[1,.46,.25,.12]:[1,.29,.12,.035]
    partials.forEach((weight,k)=>{
      const oscillator=ctx.createOscillator(), amp=ctx.createGain(), end=t+Math.min(.96,spacing+.17)
      oscillator.frequency.value=freq*(k+1)
      amp.gain.setValueAtTime(.0001,t)
      amp.gain.exponentialRampToValueAtTime(Math.max(.0002,.24*weight*volume/Math.sqrt(group.length)),t+.022)
      amp.gain.exponentialRampToValueAtTime(.0001,end)
      oscillator.connect(amp).connect(ctx.destination); oscillator.start(t); oscillator.stop(end+.01)
    })
  }))
  return (sequence.length*spacing+.25)*1000
}

function makeQuestion(id:string,i:number):Question {
  const root=[60,62,65,67,57,64,61][i%7]
  if(id==='octaves'){
    const offsets=[12,-12,24,-24,12];const diff=offsets[i%5]
    return {prompt:'Where is the second note?',options:['Higher · 1 octave','Lower · 1 octave','Higher · 2 octaves','Lower · 2 octaves'],correct:`${diff>0?'Higher':'Lower'} · ${Math.abs(diff)/12} octave${Math.abs(diff)>12?'s':''}`,tones:[[root],[root+diff]],hint:'The note name stays the same. Listen for how many registers it moves.'}
  }
  if(id==='intervals'){
    const intervals=[['Perfect fifth',7],['Major third',4],['Minor third',3],['Perfect fourth',5],['Octave',12],['Major second',2]] as const
    const [correct,d]=intervals[i%intervals.length]
    return {prompt:'What interval do you hear?',options:intervals.map(x=>x[0]),correct,tones:[[root],[root+d]],hint:'Hum the first note, then match the distance to the second.'}
  }
  if(id==='chords'){
    const forms=[['Major',[0,4,7]],['Minor',[0,3,7]],['Diminished',[0,3,6]],['Augmented',[0,4,8]]] as const
    const [quality,keys]=forms[i%4], inversion=i%3
    const voiced=keys.map((k,j)=>root+k+(j<inversion?12:0))
    return {prompt:i%2?'What is the chord’s inversion?':'What chord quality do you hear?',options:i%2?['Root position','First inversion','Second inversion']:forms.map(x=>x[0]),correct:i%2?['Root position','First inversion','Second inversion'][inversion]:quality,tones:[voiced],hint:i%2?'Listen to the lowest note and how it relates to the chord root.':'Pay attention to the third and the stability of the top note.'}
  }
  if(id==='progressions'){
    const names=['I','ii','IV','V','vi'], keys=[[0,4,7],[2,5,9],[5,9,12],[7,11,14],[9,12,16]]
    const pattern=[[0,2,3],[0,4,2],[1,3,0],[4,2,0],[2,3,0]][i%5]
    return {prompt:'Which progression do you hear?',options:names,correct:pattern.map(n=>names[n]).join(' · '),tones:pattern.map(n=>keys[n].map(k=>root+k)),hint:'Identify the chord that feels like home, then listen to how the bass moves.'}
  }
  if(id==='fine'){
    const cents=[24,-18,12,-24,8,-12][i%6]
    return {prompt:'Is the second pitch higher or lower?',options:['Higher','Lower'],correct:cents>0?'Higher':'Lower',tones:[[root],[root+cents/100]],hint:'Imagine the first pitch continuing under the second. Listen for the direction of the shift.'}
  }
  if(id==='absolute')return {prompt:'What note do you hear?',options:notes,correct:notes[root%12],tones:[[root]],hint:'Notice the character of the pitch before trying to name it.',answerTone:root}
  const degree=[7,4,9,2,5,11,0][i%7], pitch=60+degree
  return {prompt:'Which note do you hear in C major?',options:['C','D','E','F','G','A','B'],correct:notes[degree],tones:[[60,64,67],[pitch]],hint:'The first sound establishes C major. Identify the single note that follows.',answerTone:pitch}
}

function Landing({go,theme,toggle,play,playing,start}:{go:(p:string)=>void;theme:string;toggle:()=>void;play:()=>void;playing:boolean;start:()=>void}) {
  return <>
    <header className="border-b border-line">
      <div className={`${wrap} flex min-h-[76px] items-center justify-between gap-4`}>
        <Logo onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}/>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 sm:flex"><a className={`${subtle} text-muted`} href="#features">Features</a><a className={`${subtle} text-muted`} href="#how-it-works">How It Works</a></nav>
        <div className="flex items-center gap-1.5 sm:gap-3"><button aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} className={`${subtle} w-11`} onClick={toggle}><Icon name={theme==='dark'?'sun':'moon'} size={19}/></button><button className={`${subtle} hidden sm:inline-flex`} onClick={()=>go('signin')}>Sign In</button><button className={`${primary} min-h-11 px-3 sm:px-4`} onClick={start}>Get Started <Icon name="arrow" size={16}/></button></div>
      </div>
    </header>
    <main>
      <section className={`${wrap} grid items-center gap-10 pt-12 pb-16 lg:grid-cols-[1fr_1.04fr] lg:gap-13 lg:pt-[58px] lg:pb-[76px]`}>
        <div className="min-w-0">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dcd5ff] bg-wash px-3 py-1.5 text-[12px] font-semibold tracking-[.105em] text-accent"><Icon name="wave" size={16}/> EAR TRAINING FOR MUSICIANS</div>
          <h1 className="text-[clamp(2.55rem,8.8vw,4.65rem)] leading-[1.01] font-semibold tracking-[-.079em] lg:text-[clamp(3.2rem,5.16vw,4.65rem)]">Train Your Ears.<br/><span className="text-accent">Understand Music.</span></h1>
          <p className="mt-6 max-w-[420px] text-[17px] leading-[1.7] text-muted">Build a sharper musical ear. Master notes, intervals, and harmony with focused listening exercises.</p>
          <div className="mt-7 flex flex-wrap gap-3"><button className={primary} onClick={start}>Start Training <Icon name="arrow" size={17}/></button><a className={secondary} href="#features">Explore Features <Icon name="down" size={16}/></a></div>
          <p className="mt-6 flex items-center gap-2 text-sm text-muted"><Icon name="head" size={17}/> Headphones recommended. Curiosity required.</p>
        </div>
        <div className="relative isolate h-[365px] overflow-hidden rounded-[25px] bg-[#3420ad] text-white shadow-[0_24px_50px_-30px_#291b89a0] sm:h-[450px] lg:h-[468px]">
          <Wave active={playing} hero/>
          <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-2 sm:inset-x-7 sm:top-7"><span className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#2a157c] px-3 py-1.5 text-[12px] font-semibold tracking-[.12em]"><span className="size-[7px] rounded-full bg-[#c2b1ff]"/> SOUND STUDIO</span><span className="font-mono text-[12px] tracking-wide text-[#ece5ff]">FIG. 01 / SIGNAL</span></div>
          <div className="absolute inset-x-5 bottom-5 rounded-xl border border-[#b29cfb]/45 bg-[#201055]/90 p-3 backdrop-blur sm:inset-x-7 sm:bottom-7 sm:p-4">
            <div className="mb-2.5 flex items-center gap-3"><button aria-label="Play the reference tone" onClick={play} className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#3e26ce] transition hover:bg-[#e3dbff]"><Icon name={playing?'wave':'play'} size={18}/></button><div><p className="text-sm font-semibold">Reference Tone</p><p className="mt-0.5 text-sm text-[#ded3ff]">C major · Grand Piano</p></div><span className="ml-auto hidden rounded-md bg-[#543c98] px-2 py-1 font-mono text-[12px] text-white min-[400px]:inline">C4 / 261.63 Hz</span></div>
            <Piano decorative/>
          </div>
        </div>
      </section>
      <section id="features" className="scroll-mt-4 border-y border-line bg-panel">
        <div className={`${wrap} pt-12 pb-14 lg:pt-[52px] lg:pb-[58px]`}>
          <p className={eyebrow}>The curriculum</p><h2 className={`${heading} mt-3`}>A better ear, one skill at a time.</h2>
          <p className="mt-3 text-base text-muted">Five essentials for hearing music with more intention.</p>
          <div className="mt-8 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-5">
            {features.map((f,i)=><button key={f.id} onClick={()=>go(`preview:${f.id}`)} className="group min-w-0 rounded-[13px] border border-line bg-paper p-4 text-left transition hover:border-accent hover:bg-wash"><div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-[9px] bg-wash text-accent"><Icon name={f.icon}/></span><span className="font-mono text-sm text-muted">0{i+1}</span></div><h3 className="mt-4 font-semibold tracking-[-.035em]">{f.name}</h3><p className="mt-1 text-sm leading-relaxed text-muted">{f.desc}</p></button>)}
          </div>
        </div>
      </section>
      <section id="how-it-works" className={`${wrap} grid scroll-mt-4 gap-10 py-16 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:py-24`}>
        <div><p className={eyebrow}>How it works</p><h2 className={`${heading} mt-3`}>Practice that listens back.</h2><div className="mt-6 divide-y divide-line">{[['Listen','Hear a carefully chosen musical example.','head'],['Identify','Name what you heard, at your own pace.','target'],['Improve','Get feedback and practice what trips you up.','chart']].map(([title,desc,icon])=><div key={title} className="flex gap-4 py-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-wash text-accent"><Icon name={icon}/></span><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm text-muted">{desc}</p></div></div>)}</div></div>
        <div className="rounded-3xl border border-line bg-panel p-5 sm:p-8"><div className="flex items-center justify-between gap-3"><span className={eyebrow}>Exercise preview</span><span className="text-sm text-muted">01 / 05</span></div><h3 className="mt-5 text-2xl font-semibold tracking-tight">What interval do you hear?</h3><div className="mt-5 rounded-xl bg-wash px-4 py-4 text-accent"><Wave active={playing}/></div><div className="mt-5 flex flex-wrap gap-3"><button className={primary} onClick={()=>go('preview:intervals')}><Icon name="play" size={16}/> Try the exercise</button></div></div>
      </section>
      <section className="bg-[#24145e] py-16 text-center text-white"><div className={wrap}><h2 className={heading}>Hear more in the music you love.</h2><button className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-[#2b196c] transition hover:bg-[#e7dfff]" onClick={start}>Start Training <Icon name="arrow" size={17}/></button></div></section>
    </main>
    <footer className={`${wrap} flex flex-wrap items-center justify-between gap-3 py-7`}><Logo onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}/><button className={subtle} onClick={()=>go('signin')}>Sign In</button><span className="text-sm text-muted">© {new Date().getFullYear()} Aural</span></footer>
  </>
}

function Meter({value,label}:{value:number;label:string}) {
  return <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-wash"><div className="h-full rounded-full bg-brand transition-[width] duration-400" style={{width:`${value}%`}}/></div>
}
function Stat({label,value,icon}:{label:string;value:string|number;icon?:string}) {
  return <div className="min-w-0"><p className="flex items-center gap-2 text-sm text-muted">{icon&&<Icon name={icon} size={17}/>} {label}</p><p className="mt-2 text-3xl font-semibold tracking-[-.055em]">{value}</p></div>
}
function Title({label,title,description}:{label:string;title:string;description?:string}) {
  return <div><p className={eyebrow}>{label}</p><h1 className={`${heading} mt-3`}>{title}</h1>{description&&<p className="mt-3 max-w-xl text-base leading-relaxed text-muted">{description}</p>}</div>
}
function Frame({children,go,theme,toggle}:{children:ReactNode;go:(p:string)=>void;theme:string;toggle:()=>void}) {
  return <div className="min-h-screen"><header className="border-b border-line"><div className={`${wrap} flex min-h-[72px] items-center justify-between`}><Logo onClick={()=>go('landing')}/><button aria-label="Toggle color theme" className={`${subtle} w-11`} onClick={toggle}><Icon name={theme==='dark'?'sun':'moon'}/></button></div></header>{children}</div>
}
const modes=['Light','Dark','System'] as const
type Mode=typeof modes[number]
const nav=[['dashboard','Overview','home'],['tracks','Tracks','chord'],['absolute','Absolute Pitch','target'],['progress','Progress','chart'],['settings','Settings','settings']]
function Shell({children,page,go,name}:{children:ReactNode;page:string;go:(p:string)=>void;name:string}) {
  return <div className="min-h-screen md:grid md:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[234px_minmax(0,1fr)]">
    <aside className="border-b border-line bg-panel md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-r md:border-b-0">
      <div className="flex min-h-[67px] items-center justify-between px-5 md:px-6"><Logo onClick={()=>go('landing')}/><span className="text-sm font-medium text-muted md:hidden">{name || 'Guest'}</span></div>
      <nav aria-label="Practice navigation" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-panel p-1 md:static md:mt-7 md:grid-cols-1 md:gap-1 md:border-0 md:px-3 xl:px-4">{nav.map(([id,label,icon])=><button key={id} aria-current={page===id?'page':undefined} className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1 text-center text-sm font-medium leading-tight wrap-anywhere transition md:flex-row md:justify-start md:gap-3 md:px-3 ${page===id?'bg-wash text-accent':'text-muted hover:bg-wash'}`} onClick={()=>go(id)}><Icon name={icon} size={19}/>{label}</button>)}</nav>
      <div className="mt-auto hidden items-center gap-3 px-5 pb-6 md:flex"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-wash font-semibold text-accent">{(name||'G')[0].toUpperCase()}</span><div className="min-w-0"><p className="truncate text-sm font-semibold">{name||'Guest musician'}</p><p className="text-sm text-muted">Local prototype</p></div></div>
    </aside>
    <main className="mx-auto w-full max-w-[1150px] px-5 pt-8 pb-24 sm:px-10 md:pt-12 md:pb-12 xl:px-14">{children}</main>
  </div>
}
const acc=(values:Result[])=>values.length?Math.round(values.filter(r=>r.given===r.correct).length/values.length*100):0
const avg=(values:Result[])=>values.length?(values.reduce((n,r)=>n+r.seconds,0)/values.length).toFixed(1):'0.0'
function streak(values:Result[]) {
  const used=new Set(values.map(r=>r.day)), day=new Date()
  if(!used.has(getDay(day)))day.setDate(day.getDate()-1)
  let n=0
  while(used.has(getDay(day))){n++;day.setDate(day.getDate()-1)}
  return n
}
function TrackRows({items,results,start}:{items:typeof tracks;results:Result[];start:(id:string)=>void}) {
  return <div className="divide-y divide-line border-y border-line">{items.map(t=>{
    const attempts=results.filter(r=>r.id===t.id), level=attempts.length>=5&&acc(attempts)>=70?2:1
    return <div key={t.id} className="flex flex-wrap items-center gap-3 py-4 sm:gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-wash text-accent"><Icon name={t.icon}/></span><div className="min-w-[110px] flex-1"><h3 className="font-semibold">{t.name}</h3><p className="mt-0.5 text-sm text-muted">{t.desc}</p></div><div className="order-last w-full sm:order-none sm:w-36"><div className="mb-1.5 flex items-center justify-between gap-2 text-sm text-muted"><span>Level {level}</span><span>{acc(attempts)}%</span></div><Meter value={acc(attempts)} label={`${t.name} accuracy`}/></div><button className={subtle} onClick={()=>start(t.id)}>{attempts.length?'Continue':'Start'} <Icon name="arrow" size={16}/></button></div>
  })}</div>
}
function Mistakes({results}:{results:Result[]}) {
  const mistakes=new Map<string,number>()
  results.filter(r=>r.given!==r.correct).forEach(r=>{const k=`${r.given} → ${r.correct}`;mistakes.set(k,(mistakes.get(k)||0)+1)})
  return mistakes.size?<ul className="divide-y divide-line">{Array.from(mistakes).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=><li key={k} className="flex items-center justify-between gap-3 py-3 text-sm"><span>{k}</span><span className="shrink-0 text-muted">{n} {n===1?'miss':'misses'}</span></li>)}</ul>:<p className="mt-3 text-sm text-muted">No missed answers to review yet.</p>
}
function Trend({results,monthly=false}:{results:Result[];monthly?:boolean}) {
  const points=Array.from({length:monthly?4:7},(_,i)=>{
    const d=new Date()
    if(monthly)d.setMonth(d.getMonth()-3+i,1);else d.setDate(d.getDate()-6+i)
    const attempts=results.filter(r=>monthly?r.day.startsWith(`${d.getFullYear()}-${d.getMonth()+1}-`):r.day===getDay(d))
    return {label:d.toLocaleDateString(undefined,monthly?{month:'short'}:{weekday:'short'}),value:monthly?acc(attempts):Number(avg(attempts)),count:attempts.length}
  })
  const max=monthly?100:Math.max(5,...points.map(p=>p.value))
  return <div className="mt-5 flex gap-1 sm:gap-3" role="list" aria-label={monthly?'Monthly pitch accuracy':'Daily average response time'}>{points.map((p,i)=><div role="listitem" aria-label={`${p.label}: ${p.count?`${p.value}${monthly?'%':' seconds'}`:'no attempts'}`} key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1"><span className="text-[12px] text-muted">{p.count?`${p.value}${monthly?'%':'s'}`:'—'}</span><div className="relative flex h-25 w-full max-w-12 items-end rounded-md bg-wash"><div className="w-full rounded-md bg-brand" style={{height:`${(p.value/max)*100}%`}}/></div><span className="text-[12px] text-muted">{p.label}</span></div>)}</div>
}
function Exercise({id,index,total,q,answer,setAnswer,submit,next,back,playing,listen,listenAnswer,audioError,feedback,hint,setHint}:{id:string;index:number;total:number;q:Question;answer:string[];setAnswer:(v:string[])=>void;submit:()=>void;next:()=>void;back:()=>void;playing:boolean;listen:()=>void;listenAnswer:(submitted:boolean)=>void;audioError:string;feedback:Result|null;hint:boolean;setHint:(v:boolean)=>void}) {
  const isProgression=id==='progressions'
  const need=isProgression?3:1
  const correct=feedback?.given===feedback?.correct
  const set=(o:string)=>setAnswer(isProgression?[...answer,o].slice(0,3):[o])
  return <main className="mx-auto w-full max-w-[730px] px-5 pt-6 pb-12 sm:px-8 sm:pt-9">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><button className={subtle} onClick={back}><Icon name="back" size={17}/> Exit exercise</button><span className="text-sm font-semibold text-muted">Question {index+1} of {total}</span></div>
    <Meter value={Math.round((index+(feedback?1:0))/total*100)} label="Session progress"/>
    <div className="mt-9 text-center"><p className={eyebrow}>{tracks.find(t=>t.id===id)?.name}</p><h1 className="mt-2 text-[clamp(1.8rem,5vw,2.65rem)] leading-[1.12] font-semibold tracking-[-.05em]">{q.prompt}</h1></div>
    <div className="relative mt-6 overflow-hidden rounded-2xl bg-[#291573] px-5 py-5 text-center text-white sm:px-8">
      <div className="text-[#c2adff]"><Wave active={playing}/></div>
      <div className="flex flex-wrap items-center justify-center gap-3"><button onClick={listen} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#392187] hover:bg-[#eae1ff]"><Icon name="play" size={17}/>{playing?'Playing audio':'Play audio'}</button><button onClick={listen} className={`${subtle} hover:bg-[#4c3295]`}><Icon name="replay" size={17}/> Replay</button></div>
      {audioError&&<p role="status" className="mt-3 text-sm">{audioError}</p>}
    </div>
    {!feedback?<div className="mt-6">
      <p className="mb-3 text-sm font-semibold">{isProgression?'Build your answer in order':'Choose your answer'}</p>
      {isProgression&&<div className="mb-3 grid grid-cols-3 gap-2">{Array.from({length:3},(_,i)=><button key={i} aria-label={`Remove chord ${i+1}${answer[i]?`: ${answer[i]}`:''}`} disabled={!answer[i]} className={`${secondary} ${answer[i]?'bg-wash text-accent':'text-muted'}`} onClick={()=>setAnswer(answer.filter((_,j)=>j!==i))}>{answer[i]||`Chord ${i+1}`}</button>)}</div>}
      <div className="flex flex-wrap gap-2">{q.options.map(o=><button key={o} aria-pressed={!isProgression?answer.includes(o):undefined} disabled={isProgression&&answer.length===3} onClick={()=>set(o)} className={`${secondary} min-h-11 disabled:opacity-55 ${!isProgression&&answer.includes(o)?'border-accent bg-wash text-accent':''}`}>{o}</button>)}</div>
      {(id==='notes'||id==='absolute')&&<div className="mt-4"><Piano selected={answer[0]} onNote={n=>{if(q.options.includes(n))set(n)}}/></div>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><button onClick={()=>setHint(!hint)} aria-expanded={hint} className={`${subtle} text-accent`}><Icon name="bulb" size={18}/> {hint?'Hide hint':'Hint'}</button><button className={primary} disabled={answer.length!==need} onClick={submit}>Submit answer <Icon name="arrow" size={17}/></button></div>
      {hint&&<p role="status" className="mt-3 rounded-lg bg-wash p-3 text-sm">{q.hint}</p>}
    </div>:<div aria-live="polite" className="mt-6 animate-[appear_.22s_ease-out] rounded-xl border border-line bg-panel p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><span className={`grid size-7 place-items-center rounded-full ${correct?'bg-[#d6f4e2] text-[#135935]':'bg-[#fae3d9] text-[#812e21]'}`}><Icon name={correct?'check':'close'} size={16}/></span>{correct?'That’s right.':'Not quite.'}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2"><p className="text-sm text-muted">Your answer: <strong className="text-ink">{feedback.given}</strong></p><p className="text-sm text-muted">Correct answer: <strong className="text-ink">{feedback.correct}</strong></p></div>
      <p className="mt-3 text-sm text-muted">{q.hint}</p><div className="mt-4 flex flex-wrap gap-2"><button className={secondary} onClick={()=>listenAnswer(false)}><Icon name="head" size={17}/> Hear correct example</button>{!correct&&<button className={secondary} onClick={()=>listenAnswer(true)}>Hear your answer</button>}<button className={`${primary} sm:ml-auto`} autoFocus onClick={next}>{index+1===total?'Session results':'Next question'} <Icon name="arrow" size={17}/></button></div>
    </div>}
  </main>
}

export default function App() {
  const [page,setPage]=useState('landing'),[mode,setMode]=useState<Mode>('System'),[systemDark,setSystemDark]=useState(false)
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[instrument,setInstrument]=useState(instruments[0]),[practiceInstrument,setPracticeInstrument]=useState('Piano'),[goal,setGoal]=useState(10),[zone,setZone]=useState(Intl.DateTimeFormat().resolvedOptions().timeZone),[tempo,setTempo]=useState(100),[volume,setVolume]=useState(80),[motion,setMotion]=useState(true)
  const [notice,setNotice]=useState(''),[step,setStep]=useState(0),[sessionId,setSessionId]=useState('notes'),[sessionType,setSessionType]=useState('regular'),[index,setIndex]=useState(0),[offset,setOffset]=useState(0)
  const [answers,setAnswers]=useState<string[]>([]),[feedback,setFeedback]=useState<Result|null>(null),[hint,setHint]=useState(false),[session,setSession]=useState<Result[]>([]),[history,setHistory]=useState<Result[]>([]),[playing,setPlaying]=useState(false),[audioError,setAudioError]=useState('')
  const started=useRef(Date.now()), audioTimer=useRef<number|undefined>(undefined), content=useRef<HTMLDivElement>(null)
  const theme=(mode==='Dark'||(mode==='System'&&systemDark))?'dark':'light'
  useEffect(()=>{const media=window.matchMedia('(prefers-color-scheme: dark)');const update=()=>setSystemDark(media.matches);update();media.addEventListener('change',update);return ()=>media.removeEventListener('change',update)},[])
  useEffect(()=>{document.documentElement.dataset.theme=theme},[theme])
  useEffect(()=>{document.documentElement.dataset.motion=motion?'on':'off'},[motion])
  useEffect(()=>{window.scrollTo({top:0,behavior:'instant'});if(page!=='landing')content.current?.focus({preventScroll:true})},[page])
  const toggle=()=>setMode(theme==='dark'?'Light':'Dark')
  async function play(tones:number[][], reference=false){
    window.clearTimeout(audioTimer.current)
    setAudioError('')
    try { const duration=await sound(tones,reference?instruments[0]:instrument,tempo,volume/100);setPlaying(true);audioTimer.current=window.setTimeout(()=>setPlaying(false),duration) }
    catch {setPlaying(false);setAudioError('Audio is unavailable. Check your browser’s sound settings and try again.')}
  }
  function go(p:string){setNotice(''); if(p.startsWith('preview:')){start(p.split(':')[1],'preview');return}setPage(p)}
  function start(id:string,type='regular'){
    setSessionId(id);setSessionType(type);setIndex(0);setOffset(type==='regular'?history.filter(r=>r.id===id).length:0);setAnswers([]);setFeedback(null);setHint(false);setSession([]);started.current=Date.now();setPage('exercise')
  }
  const total=sessionType==='placement'?3:sessionType==='preview'?3:5
  const activeId=sessionType==='placement'?['notes','intervals','chords'][index]:sessionId
  const q=makeQuestion(activeId,index+offset)
  function submit(){
    if(feedback||answers.length!==(activeId==='progressions'?3:1))return
    const r={id:activeId,given:answers.join(' · '),correct:q.correct,seconds:(Date.now()-started.current)/1000,day:getDay()}
    setFeedback(r);setSession([...session,r]);if(sessionType!=='preview')setHistory([...history,r])
  }
  function next(){
    if(index+1===total){go('summary');return}
    setIndex(index+1);setFeedback(null);setAnswers([]);setHint(false);started.current=Date.now();window.scrollTo({top:0,behavior:'instant'});content.current?.focus({preventScroll:true})
  }
  function compare(submitted:boolean){
    if(!submitted||!feedback){void play(q.tones);return}
    const i=q.options.indexOf(feedback.given)
    const root=q.tones[0][0]
    let example=q.tones
    if(activeId==='notes'||activeId==='absolute'){const midi=(activeId==='notes'?60:Math.floor((q.answerTone||60)/12)*12)+notes.indexOf(feedback.given);example=activeId==='notes'?[q.tones[0],[midi]]:[[midi]]}
    if(activeId==='intervals')example=[[root],[root+[7,4,3,5,12,2][i]]]
    if(activeId==='octaves')example=[[root],[root+[12,-12,24,-24][i]]]
    if(activeId==='fine')example=[[root],[root+(i===0?.24:-.24)]]
    if(activeId==='chords') {
      if(q.options.includes('Major'))example=[[[0,4,7],[0,3,7],[0,3,6],[0,4,8]][i].map(n=>root+n)]
      else {const base=[60,62,65,67,57,64,61][(index+offset)%7]; example=[q.tones[0].map(n=>base+(n-base+12)%12).sort((a,b)=>a-b).map((n,j)=>n+(j<i?12:0))]}
    }
    if(activeId==='progressions')example=feedback.given.split(' · ').map(n=>[[0,4,7],[2,5,9],[5,9,12],[7,11,14],[9,12,16]][q.options.indexOf(n)].map(k=>[60,62,65,67,57,64,61][(index+offset)%7]+k))
    void play(example)
  }
  const signing=page==='signin'||page==='signup'||page==='forgot'
  const today=history.filter(r=>r.day===getDay())
  const absolute=history.filter(r=>r.id==='absolute')
  const weak=tracks.filter(t=>history.some(r=>r.id===t.id)).sort((a,b)=>acc(history.filter(r=>r.id===a.id))-acc(history.filter(r=>r.id===b.id)))[0]
  const nextId=weak?.id||'notes'
  const minutes=Math.round(today.reduce((n,r)=>n+r.seconds,0)/60)
  const startFlow=()=>go(name?'dashboard':'signup')
  const localAuth=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    if(page==='forgot'){setNotice('This prototype does not send reset emails. You can return to sign in and continue locally.');return}
    const mail=String(form.get('email'))
    setEmail(mail)
    setName(String(form.get('name')||mail.split('@')[0]))
    if(page==='signup'){setStep(0);go('onboarding')}else go('dashboard')
  }
  let view:ReactNode
  if(page==='landing')view=<Landing go={go} theme={theme} toggle={toggle} play={()=>void play([[60]],true)} playing={playing} start={startFlow}/>
  else if(signing)view=<Frame go={go} theme={theme} toggle={toggle}><main className="mx-auto max-w-[480px] px-5 py-12 sm:py-20"><Title label="Aural studio" title={page==='signin'?'Welcome back.':page==='signup'?'Find your better ear.':'Reset your password.'} description={page==='forgot'?'Enter your email to preview the reset flow.':'A listening practice built around you.'}/><form onSubmit={localAuth} key={page} className="mt-7 space-y-4 rounded-2xl border border-line bg-panel p-5 sm:p-7">
    {page==='signup'&&<label className="block text-sm font-semibold">Name<input className={field} name="name" autoComplete="name" required placeholder="Your name"/></label>}
    <label className="block text-sm font-semibold">Email<input className={field} type="email" name="email" autoComplete="email" defaultValue={email} required placeholder="you@example.com"/></label>
    {page!=='forgot'&&<label className="block text-sm font-semibold">Password<input className={field} type="password" minLength={8} autoComplete={page==='signup'?'new-password':'current-password'} required placeholder="At least 8 characters"/></label>}
    <p className="text-sm text-muted">Prototype only. No account is created and passwords are not stored.</p>
    {notice&&<p className="rounded-lg bg-wash p-3 text-sm" role="status">{notice}</p>}
    <button className={`${primary} w-full`} type="submit">{page==='signin'?'Sign In':page==='signup'?'Create Account':'Preview reset'} <Icon name="arrow" size={17}/></button>
    <div className="flex flex-wrap justify-between gap-1">{page==='signin'?<><button type="button" className={`${subtle} text-accent`} onClick={()=>go('signup')}>Create account</button><button type="button" className={`${subtle} text-accent`} onClick={()=>go('forgot')}>Forgot password?</button></>:<button type="button" className={`${subtle} text-accent`} onClick={()=>go('signin')}>Back to sign in</button>}</div>
  </form></main></Frame>
  else if(page==='onboarding'){
    const titles=[`Welcome, ${name}.`,'What do you play?','Set your practice pace.','Find your starting point.']
    const descriptions=['A few quick choices will help shape your listening practice.','Choose the instrument you spend the most time with.','Pick a daily practice goal. You can change it anytime.','Try three short listening questions to see which skills to practice first.']
    view=<Frame go={go} theme={theme} toggle={toggle}><main className="mx-auto max-w-[610px] px-5 py-12 sm:py-18"><div className="mb-8"><p className="mb-2 text-sm text-muted">Setup · Step {step+1} of 4</p><Meter value={(step+1)*25} label="Setup progress"/></div><Title label="Make it yours" title={titles[step]} description={descriptions[step]}/>
      {step===0&&<div className="mt-6 rounded-2xl bg-wash px-5 py-7 text-accent"><Wave/></div>}
      {step===1&&<div className="mt-6 grid grid-cols-2 gap-2">{['Piano','Guitar','Voice','Strings','Wind / Brass','Other'].map(n=><button className={`${secondary} ${practiceInstrument===n?'border-accent bg-wash text-accent':''}`} aria-pressed={practiceInstrument===n} onClick={()=>setPracticeInstrument(n)} key={n}>{n}</button>)}</div>}
      {step===2&&<div className="mt-6 flex flex-wrap gap-2">{[5,10,15,20].map(n=><button className={`${secondary} ${goal===n?'border-accent bg-wash text-accent':''}`} aria-pressed={goal===n} onClick={()=>setGoal(n)} key={n}>{n} min</button>)}</div>}
      {step===3&&<p className="mt-5 flex gap-2 text-sm text-muted"><Icon name="head" size={18}/> For the clearest sound, use headphones.</p>}
      <div className="mt-7 flex flex-wrap justify-between gap-2"><button className={subtle} onClick={()=>step?setStep(step-1):go('signup')}><Icon name="back" size={17}/> Back</button>{step===3&&<button className={subtle} onClick={()=>go('dashboard')}>Skip placement</button>}<button className={primary} onClick={()=>step===3?start('notes','placement'):setStep(step+1)}>{step===3?'Start placement':'Continue'} <Icon name="arrow" size={17}/></button></div>
    </main></Frame>
  } else if(page==='exercise')view=<Frame go={go} theme={theme} toggle={toggle}><Exercise id={activeId} index={index} total={total} q={q} answer={answers} setAnswer={setAnswers} submit={submit} next={next} back={()=>go(sessionType==='preview'?'landing':sessionType==='placement'?'onboarding':'tracks')} playing={playing} listen={()=>void play(q.tones)} listenAnswer={compare} audioError={audioError} feedback={feedback} hint={hint} setHint={setHint}/></Frame>
  else if(page==='summary')view=<Frame go={go} theme={theme} toggle={toggle}><main className="mx-auto max-w-[730px] px-5 py-12 sm:px-8 sm:py-16"><Title label={sessionType==='placement'?'Placement results':'Session summary'} title={sessionType==='placement'?'Your starting point.':'Practice complete.'} description={sessionType==='placement'?(acc(session)>=67?'You have a solid foundation. Try continuing with intervals.':'Start with notes in a key to build a reliable tonal reference.'):'Take a moment to see what you heard clearly and what to revisit.'}/><div className="mt-6 grid grid-cols-2 gap-5 rounded-xl border border-line bg-panel p-5 sm:grid-cols-3"><Stat label="Accuracy" value={`${acc(session)}%`}/><Stat label="Completed" value={`${session.length}/${total}`}/><Stat label="Avg. response" value={`${avg(session)}s`}/><Stat label="Correct" value={session.filter(r=>r.given===r.correct).length}/><Stat label="Incorrect" value={session.filter(r=>r.given!==r.correct).length}/></div><h2 className="mt-6 font-semibold">Skills practiced</h2><p className="mt-2 text-sm text-muted">{tracks.filter(t=>session.some(r=>r.id===t.id)).map(t=>t.name).join(', ')}</p><h2 className="mt-5 font-semibold">Areas to improve</h2><Mistakes results={session}/><div className="mt-7 flex flex-wrap gap-3"><button className={secondary} onClick={()=>go(sessionType==='preview'?'landing':sessionType==='placement'?'dashboard':'progress')}>Finish</button><button className={primary} onClick={()=>sessionType==='preview'?startFlow():sessionType==='placement'?start(acc(session)>=67?'intervals':'notes'):start(sessionId)}>Continue <Icon name="arrow" size={17}/></button></div></main></Frame>
  else {
    let inner:ReactNode
    if(page==='dashboard')inner=<><Title label={new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})} title={`Good to see you${name?`, ${name}`:''}.`} description="A little focused listening goes a long way."/><section className="relative mt-7 overflow-hidden rounded-2xl bg-[#28166d] p-6 text-white sm:p-8"><div className="pointer-events-none absolute inset-y-0 right-0 hidden w-2/5 items-center text-[#a990ff] sm:flex"><Wave/></div><div className="relative max-w-sm"><p className="text-sm font-semibold tracking-wider text-[#e1d5ff] uppercase">Today’s practice plan</p><h2 className="mt-2 text-3xl font-semibold tracking-[-.04em]">{tracks.find(t=>t.id===nextId)?.name}</h2><p className="mt-2 text-sm text-[#e1d5ff]">Five questions to sharpen your listening.</p><button className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-[#2e1b78] hover:bg-[#eee8ff]" onClick={()=>start(nextId)}>Continue Training <Icon name="arrow" size={17}/></button></div></section><div className="mt-7 grid grid-cols-2 gap-5 border-b border-line pb-6 sm:grid-cols-3"><Stat label="Practice streak" icon="fire" value={`${streak(history)} days`}/><Stat label="Daily practice" icon="clock" value={`${minutes} / ${goal} min`}/><Stat label="Overall accuracy" icon="chart" value={`${acc(history)}%`}/></div><section className="mt-7"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold tracking-tight">Learning tracks</h2><button className={`${subtle} text-accent`} onClick={()=>go('tracks')}>All tracks <Icon name="arrow" size={16}/></button></div><TrackRows items={[tracks[0],tracks[2],tracks[5]]} results={history} start={start}/></section><section className="mt-7"><h2 className="text-xl font-semibold tracking-tight">Skills to revisit</h2><p className="mt-2 text-sm text-muted">{weak?`${weak.name} has your lowest accuracy so far.`:'Complete a few questions to find the skills that need the most attention.'}</p></section></>
    else if(page==='tracks')inner=<><Title label="Curriculum" title="Learning tracks." description="Build a tonal foundation with relative pitch, or take on a separate pitch challenge."/><h2 className="mt-8 mb-3 text-xl font-semibold">Relative Pitch</h2><TrackRows items={tracks.slice(0,5)} results={history} start={start}/><div className="my-4 flex items-center gap-2 text-sm text-muted"><Icon name={history.some(r=>acc(history.filter(x=>x.id===r.id))>=70&&history.filter(x=>x.id===r.id).length>=5&&r.id!=='absolute'&&r.id!=='fine')?'check':'lock'} size={17}/><span>Level 2 unlocks for each skill after 5 answers and at least 70% accuracy.</span></div><h2 className="mt-7 mb-3 text-xl font-semibold">Independent practice</h2><TrackRows items={tracks.slice(5)} results={history} start={start}/></>
    else if(page==='absolute')inner=<><Title label="Independent training track" title="Absolute Pitch." description="Recognize a note by its pitch alone, without a reference tone."/><div className="mt-7 rounded-2xl bg-wash p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-4"><Stat label="Current level" value={absolute.length>=5&&acc(absolute)>=70?'02 · Developing':'01 · Foundations'}/><button className={primary} onClick={()=>start('absolute')}>Identify notes <Icon name="arrow" size={17}/></button></div><p className="mt-5 mb-2 text-sm text-muted">Training accuracy · {acc(absolute)}%</p><Meter value={acc(absolute)} label="Absolute Pitch accuracy"/></div><h2 className="mt-7 text-xl font-semibold">Recognized notes</h2><div className="mt-3 flex flex-wrap gap-2">{notes.map(n=><span key={n} className={`grid size-11 place-items-center rounded-lg border border-line text-sm font-semibold ${absolute.some(r=>r.given===n&&r.correct===n)?'bg-wash text-accent':'text-muted'}`}>{n}</span>)}</div><div className="mt-7 grid gap-6 sm:grid-cols-2"><section className="rounded-xl border border-line bg-panel p-5"><h2 className="font-semibold">Commonly confused notes</h2><Mistakes results={absolute}/></section><section className="rounded-xl border border-line bg-panel p-5"><h2 className="font-semibold">Monthly benchmarks</h2><Trend results={absolute} monthly/></section></div></>
    else if(page==='progress')inner=<><div className="flex flex-wrap items-end justify-between gap-4"><Title label="Listening analytics" title="Your progress." description="See how your ear is developing, one practice session at a time."/><button className={primary} onClick={()=>start(nextId)}>Fix My Weaknesses <Icon name="arrow" size={17}/></button></div><div className="my-6 grid grid-cols-2 gap-5 rounded-xl border border-line bg-panel p-5 sm:grid-cols-3"><Stat label="Overall mastery" value={`${acc(history)}%`}/><Stat label="Practice streak" value={`${streak(history)} days`}/><Stat label="Avg. response" value={`${avg(history)}s`}/></div><h2 className="mb-3 text-xl font-semibold">Mastery by skill</h2><TrackRows items={tracks} results={history} start={start}/><div className="mt-7 grid gap-4 lg:grid-cols-2"><section className="rounded-xl border border-line bg-panel p-5"><h2 className="font-semibold">Response-time trend</h2><Trend results={history}/></section><section className="rounded-xl border border-line bg-panel p-5"><h2 className="font-semibold">Absolute-pitch benchmarks</h2><Trend results={absolute} monthly/></section><section className="rounded-xl border border-line bg-panel p-5 lg:col-span-2"><h2 className="font-semibold">Common mistakes and confusing pairs</h2><Mistakes results={history}/></section></div></>
    else inner=<><Title label="Your studio" title="Settings." description="Personalize how Aural looks, sounds, and fits into your practice."/><div className="mt-7 divide-y divide-line border-y border-line">
      <section className="py-5"><h2 className="text-xl font-semibold">Appearance</h2><div className="mt-3 flex flex-wrap gap-2">{modes.map(m=><button key={m} aria-pressed={mode===m} className={`${secondary} ${mode===m?'border-accent bg-wash text-accent':''}`} onClick={()=>setMode(m)}>{m==='System'?'System default':`${m} mode`}</button>)}</div></section>
      <section className="py-5"><h2 className="text-xl font-semibold">Audio</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Playback instrument<select className={field} value={instrument} onChange={e=>setInstrument(e.target.value)}>{instruments.map(i=><option key={i}>{i}</option>)}</select></label><label className="text-sm font-semibold">Tempo<select className={field} value={tempo} onChange={e=>setTempo(Number(e.target.value))}>{[70,85,100,115,130].map(n=><option value={n} key={n}>{n} BPM</option>)}</select></label><label className="text-sm font-semibold">Volume · {volume}%<input className="block h-11 w-full accent-brand" type="range" min={10} max={100} value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label><div><button className={secondary} onClick={()=>void play([[60],[64],[67]])}><Icon name="play" size={17}/> {playing?'Playing example':'Test playback'}</button>{audioError&&<p role="status" className="mt-2 text-sm text-muted">{audioError}</p>}</div></div></section>
      <section className="py-5"><h2 className="text-xl font-semibold">Account</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Profile name<input className={field} value={name} onChange={e=>setName(e.target.value)}/></label><label className="text-sm font-semibold">Email<input className={field} type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label></div><p className="mt-3 text-sm text-muted">Profile and preferences are temporary. Password and account changes aren’t available in this prototype.</p><button className={`${subtle} mt-2 text-accent`} onClick={()=>{setName('');setEmail('');setHistory([]);go('landing')}}>End local session and clear practice history</button></section>
      <section className="py-5"><h2 className="text-xl font-semibold">Preferences</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Timezone<input className={field} value={zone} onChange={e=>setZone(e.target.value)}/></label><label className="text-sm font-semibold">Your instrument<select className={field} value={practiceInstrument} onChange={e=>setPracticeInstrument(e.target.value)}>{['Piano','Guitar','Voice','Strings','Wind / Brass','Other'].map(n=><option key={n}>{n}</option>)}</select></label><label className="text-sm font-semibold">Daily practice goal<select className={field} value={goal} onChange={e=>setGoal(Number(e.target.value))}>{[5,10,15,20].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label><label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold"><input type="checkbox" className="size-5 accent-brand" checked={!motion} onChange={e=>setMotion(!e.target.checked)}/> Reduce animations</label></div></section>
    </div></>
    view=<Shell page={page} go={go} name={name}>{inner}</Shell>
  }
  return <div tabIndex={-1} ref={content} className="min-h-screen outline-none transition-colors">{view}</div>
}
