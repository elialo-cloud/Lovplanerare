import { useEffect, useMemo, useState } from 'react'
import { Plus, CalendarDays, Clock3, X, Pencil, Trash2, Copy, Printer, Download, Upload, Settings2 } from 'lucide-react'

const uid=()=>globalThis.crypto?.randomUUID?.()||String(Date.now()+Math.random())
const starter=[
 {title:'Utelek',category:'Utomhus',duration:60,color:'green'},
 {title:'Skapande',category:'Skapande',duration:60,color:'orange'},
 {title:'Rörelselek',category:'Rörelse',duration:45,color:'blue'},
 {title:'Bygg och konstruktion',category:'Inomhuslek',duration:60,color:'purple'},
 {title:'Mellis',category:'Måltider',duration:30,color:'yellow'},
 {title:'Utflykt',category:'Utflykt',duration:120,color:'teal'}
]
const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const dateISO=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
const dateLabel=s=>new Date(s+'T12:00:00').toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'})
const makeDay=date=>({id:uid(),date,notes:'',activities:[]})
const makePlan=()=>({id:uid(),name:'Jullovet',days:[],library:starter.map(a=>({...a,id:uid()})),categories:['Utomhus','Skapande','Rörelse','Inomhuslek','Utflykt','Måltider']})
function load(){try{const d=JSON.parse(localStorage.getItem('lovplanerare-data-v2'));if(d?.plans?.length)return d}catch{}return {plans:[makePlan()],activeId:null}}
export default function App(){
 const [initial]=useState(load)
 const [data,setData]=useState(initial)
 const [activeId,setActiveId]=useState(initial.activeId||initial.plans[0].id)
 const [dayId,setDayId]=useState(null)
 const [picker,setPicker]=useState(false)
 const [manage,setManage]=useState(false)
 const [edit,setEdit]=useState(null)
 const [hoverTime,setHoverTime]=useState(null)
 const [message,setMessage]=useState('')
 const [startDate,setStartDate]=useState('2026-12-21')
 const [endDate,setEndDate]=useState('2027-01-08')
 const [search,setSearch]=useState('')
 const [showNotes,setShowNotes]=useState(false)
 const plan=data.plans.find(p=>p.id===activeId)||data.plans[0]
 const day=plan.days.find(d=>d.id===dayId)||plan.days[0]||null
 useEffect(()=>{localStorage.setItem('lovplanerare-data-v2',JSON.stringify({...data,activeId}))},[data,activeId])
 useEffect(()=>{if(day&&day.id!==dayId)setDayId(day.id)},[day,dayId])
 const patchPlan=fn=>setData(d=>({...d,plans:d.plans.map(p=>p.id===plan.id?fn(p):p)}))
 const patchDay=(id,fn)=>patchPlan(p=>({...p,days:p.days.map(d=>d.id===id?fn(d):d)}))
 const createDays=()=>{if(!startDate||!endDate||endDate<startDate){setMessage('Välj ett giltigt datumintervall.');return}const days=[];const cur=new Date(startDate+'T12:00:00'),last=new Date(endDate+'T12:00:00');while(cur<=last){if(cur.getDay()>0&&cur.getDay()<6)days.push(makeDay(dateISO(cur)));cur.setDate(cur.getDate()+1)}if(!days.length){setMessage('Välj minst en vardag.');return}patchPlan(p=>({...p,days:[...p.days,...days]}));setDayId(days[0].id)}
 const range=useMemo(()=>{const end=(day?.activities||[]).reduce((n,a)=>Math.max(n,(Number(a.start)||480)+(Number(a.duration)||60)),16*60);return {from:8*60,to:Math.max(16*60,Math.ceil(end/60)*60)}},[day])
 const pxPerHour=56
 const height=(range.to-range.from)/60*pxPerHour
 const addAt=(item,start)=>{const a={...item,id:uid(),start:Math.round(start/15)*15,duration:Number(item.duration)||60};patchDay(day.id,d=>({...d,activities:[...d.activities,a]}));setPicker(false);setEdit(null)}
 const nextStart=()=>Math.max(8*60,Math.ceil((day.activities||[]).reduce((n,a)=>Math.max(n,a.start+a.duration),8*60)/15)*15)
 const update=(id,patch)=>patchDay(day.id,d=>({...d,activities:d.activities.map(a=>a.id===id?{...a,...patch}:a)}))
 const remove=(id)=>{patchDay(day.id,d=>({...d,activities:d.activities.filter(a=>a.id!==id)}));setEdit(null)}
 const openNew=(start=nextStart())=>setEdit({kind:'day-new',title:'',start,duration:60,staff:'',color:'green'})
 const saveEdit=()=>{if(!edit?.title?.trim())return;const start=typeof edit.start==='number'?edit.start:(()=>{const [h,m]=(edit.start||'08:00').split(':').map(Number);return h*60+m})();const item={title:edit.title.trim(),start,duration:Number(edit.duration)||60,staff:edit.staff||'',color:edit.color||'green'};if(edit.kind==='day-new')patchDay(day.id,d=>({...d,activities:[...d.activities,{...item,id:uid()}]}));else if(edit.kind==='day')update(edit.id,item);else if(edit.kind==='library-new')patchPlan(p=>({...p,library:[...p.library,{...item,id:uid(),category:edit.category||'Övrigt'}]}));else if(edit.kind==='library')patchPlan(p=>({...p,library:p.library.map(a=>a.id===edit.id?{...a,...item,category:edit.category}:a)}));setEdit(null)}
 const copyDay=()=>{const i=plan.days.findIndex(d=>d.id===day.id),next=plan.days[i+1];if(!next){setMessage('Lägg till nästa dag först.');return}patchDay(next.id,d=>({...d,notes:day.notes,activities:day.activities.map(a=>({...a,id:uid()}))}));setMessage('Dagen kopierades till nästa dag.')}
 const backup=()=>{const blob=new Blob([JSON.stringify({...data,activeId},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='lovplanerare-backup.json';a.click();URL.revokeObjectURL(url)}
 const restore=e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.plans?.length)throw Error();setData(d);setActiveId(d.activeId||d.plans[0].id);setDayId(null);setMessage('Säkerhetskopian är återställd.')}catch{setMessage('Kunde inte läsa säkerhetskopian.')}};r.readAsText(f);e.target.value=''}
 const hoverAt=e=>{const r=e.currentTarget.getBoundingClientRect();const m=range.from+(e.clientY-r.top)/r.height*(range.to-range.from);setHoverTime(Math.max(range.from,Math.min(range.to-15,Math.round(m/15)*15)))}
 const activities=plan.library.filter(a=>[a.title,a.category].join(' ').toLowerCase().includes(search.toLowerCase()))
 return <div className="app">
  <header className="topbar"><div className="brand"><span>✳</span> Lovplaneraren</div><div className="topbarRight"><span className="autosave">● Sparas automatiskt</span><button className="iconButton" title="Säkerhetskopia" onClick={backup}><Download size={17}/></button><label className="iconButton" title="Återställ"><Upload size={17}/><input hidden type="file" accept="application/json" onChange={restore}/></label></div></header>
  <main>
   <div className="pageTitle"><div><p>LOVPLANERING</p><input aria-label="Planens namn" value={plan.name} onChange={e=>patchPlan(p=>({...p,name:e.target.value}))}/></div>{data.plans.length>1&&<select value={plan.id} onChange={e=>{setActiveId(e.target.value);setDayId(null)}}>{data.plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}<button className="newPlan" onClick={()=>{const p=makePlan();p.name='Nytt lov';setData(d=>({...d,plans:[...d.plans,p]}));setActiveId(p.id);setDayId(null)}}><Plus size={16}/> Nytt lov</button></div>
   {!day?<section className="firstStep"><div className="calendarIcon"><CalendarDays size={26}/></div><h1>Vilka dagar ska planeras?</h1><p>Välj första och sista dagen. Vardagarna skapas automatiskt.</p><div className="dateInputs"><label>Första dagen<input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)}/></label><label>Sista dagen<input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)}/></label></div><button className="mainButton" onClick={createDays}>Skapa dagar</button></section>
   :<><div className="dayStrip"><div className="dayList">{plan.days.map((d,i)=><button key={d.id} className={'dayChip '+(day.id===d.id?'current':'')} onClick={()=>setDayId(d.id)}><small>{new Date(d.date+'T12:00:00').toLocaleDateString('sv-SE',{weekday:'short'})}</small><b>{new Date(d.date+'T12:00:00').getDate()}</b></button>)}</div><button className="addDay" onClick={()=>{const last=plan.days.at(-1);const d=new Date((last?.date||dateISO(new Date()))+'T12:00:00');d.setDate(d.getDate()+1);const n=makeDay(dateISO(d));patchPlan(p=>({...p,days:[...p.days,n]}));setDayId(n.id)}}><Plus size={18}/><span>Dag</span></button></div>
    <div className="dayTitle"><div><span>DIN PLANERING</span><h1>{dateLabel(day.date)}</h1></div><div className="dayTools"><button onClick={()=>setShowNotes(!showNotes)}>Anteckningar</button><button onClick={copyDay}><Copy size={15}/> Kopiera dag</button><button onClick={()=>window.print()}><Printer size={15}/> Skriv ut</button></div></div>
    {showNotes&&<textarea className="notes" placeholder="Anteckningar för dagen..." value={day.notes||''} onChange={e=>patchDay(day.id,d=>({...d,notes:e.target.value}))}/>}
    <section className="schedulePanel"><div className="scheduleHeader"><div><h2>Dagens schema</h2><p>{day.activities.length===0?'Lägg till dagens första aktivitet.':'Klicka på ett block för att ändra det.'}</p></div><button className="mainButton addActivityButton" onClick={()=>{setPicker(true);setSearch('')}}><Plus size={18}/> Lägg till aktivitet</button></div>
     <div className="timeline"><div className="timeColumn" style={{height}}>{Array.from({length:(range.to-range.from)/60+1},(_,i)=><span key={i} style={{top:i*pxPerHour-7}}>{time(range.from+i*60)}</span>)}</div><div className="timeTrack" style={{height}} onMouseMove={hoverAt} onMouseLeave={()=>setHoverTime(null)} onClick={()=>openNew(hoverTime??nextStart())}>{Array.from({length:(range.to-range.from)*4/60},(_,i)=><div className={'quarterLine '+(i%4===0?'hour':'')} key={i} style={{top:i*pxPerHour/4}}/>)}{hoverTime!==null&&<div className="timePreview" style={{top:(hoverTime-range.from)*pxPerHour/60}}><b>{time(hoverTime)}</b></div>}{day.activities.map(a=><button key={a.id} className={'activityBlock '+(a.color||'green')} style={{top:(a.start-range.from)*pxPerHour/60,height:Math.max(24,a.duration*pxPerHour/60)}} onClick={e=>{e.stopPropagation();setEdit({...a,kind:'day',start:String(a.start),staff:Array.isArray(a.staff)?a.staff.join(', '):(a.staff||'')})}}><b>{a.title}</b><span>{time(a.start)}–{time(a.start+a.duration)}{a.staff?' · '+a.staff:''}</span><i><Pencil size={12}/></i></button>)}</div></div>
     <div className="scheduleFooter"><Clock3 size={14}/> För muspekaren över schemat för att se tiden. Klicka där du vill lägga en aktivitet.</div>
    </section>
   </>}
  </main>
  {picker&&<div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget)setPicker(false)}}><section className="dialog activityDialog"><div className="dialogTop"><div><h2>Välj aktivitet</h2><p>Tryck på en aktivitet för att lägga in den kl. {time(nextStart())}.</p></div><button className="close" onClick={()=>setPicker(false)}><X/></button></div><input className="searchInput" placeholder="Sök bland aktiviteter..." value={search} onChange={e=>setSearch(e.target.value)}/><div className="pickList">{activities.map(a=><button key={a.id} onClick={()=>addAt(a,nextStart())}><span className={'dot '+(a.color||'green')}/><span><b>{a.title}</b><small>{a.duration} min</small></span><Plus size={17}/></button>)}</div><div className="dialogBottom"><button className="plainButton" onClick={()=>{setPicker(false);setManage(true)}}><Settings2 size={15}/> Hantera aktiviteter</button><button className="plainButton" onClick={()=>{setPicker(false);openNew()}}><Plus size={15}/> Skapa egen aktivitet</button></div></section></div>}
  {manage&&<div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget)setManage(false)}}><section className="dialog manageDialog"><div className="dialogTop"><div><h2>Aktiviteter</h2><p>Välj, ändra eller skapa aktiviteter.</p></div><button className="close" onClick={()=>setManage(false)}><X/></button></div><button className="mainButton createLibrary" onClick={()=>{setManage(false);setEdit({kind:'library-new',title:'',duration:60,category:'Utomhus',color:'green'})}}><Plus size={16}/> Skapa aktivitet</button>{plan.library.map(a=><div className="libraryItem" key={a.id}><span className={'dot '+(a.color||'green')}/><b>{a.title}</b><small>{a.duration} min</small><button onClick={()=>{setManage(false);setEdit({...a,kind:'library'})}}><Pencil size={14}/></button><button onClick={()=>patchPlan(p=>({...p,library:p.library.filter(x=>x.id!==a.id)}))}><Trash2 size={14}/></button></div>)}</section></div>}
  {edit&&<div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget)setEdit(null)}}><section className="dialog editDialog"><div className="dialogTop"><h2>{edit.kind==='day'?'Ändra aktivitet':'Ny aktivitet'}</h2><button className="close" onClick={()=>setEdit(null)}><X/></button></div><label>Vad ska ni göra?<input autoFocus value={edit.title||''} onChange={e=>setEdit(x=>({...x,title:e.target.value}))}/></label><div className="formRow"><label>Starttid<input type="time" step="900" value={typeof edit.start==='number'?time(edit.start):edit.start||time(nextStart())} onChange={e=>setEdit(x=>({...x,start:e.target.value}))}/></label><label>Hur länge?<select value={edit.duration||60} onChange={e=>setEdit(x=>({...x,duration:Number(e.target.value)}))}>{[15,30,45,60,90,120,150,180,240].map(n=><option key={n} value={n}>{n>=60?n/60+' tim':n+' min'}</option>)}</select></label></div><label>Ansvarig (valfritt)<input placeholder="Skriv namn" value={edit.staff||''} onChange={e=>setEdit(x=>({...x,staff:e.target.value}))}/></label>{(edit.kind==='library'||edit.kind==='library-new')&&<label>Kategori<input value={edit.category||''} onChange={e=>setEdit(x=>({...x,category:e.target.value}))}/></label>}<div className="dialogActions">{edit.kind==='day'&&<button className="deleteButton" onClick={()=>remove(edit.id)}>Ta bort</button>}<button className="plainButton" onClick={()=>setEdit(null)}>Avbryt</button><button className="mainButton" onClick={saveEdit}>Spara</button></div></section></div>}
  {message&&<button className="toast" onClick={()=>setMessage('')}>{message}　×</button>}
 </div>
}
