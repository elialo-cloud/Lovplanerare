import { useEffect, useMemo, useState } from 'react'
import { Plus, Minus, Trash2, Printer, ChevronRight, CalendarDays, Clock3, UserRound, Check, X, ImageDown } from 'lucide-react'
const START=420, END=1080, HOUR_HEIGHT=36
const uid=()=>globalThis.crypto?.randomUUID?.()||String(Date.now()+Math.random())
const clock=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')
const snap=v=>Math.max(START,Math.min(END-15,Math.round(v/15)*15))
const starter=[
{id:'a1',title:'Skapande',emoji:'🎨',color:'peach',duration:60},{id:'a2',title:'Utelek',emoji:'🌳',color:'green',duration:60},
{id:'a3',title:'Utflykt',emoji:'🚌',color:'blue',duration:120},{id:'a4',title:'Rörelselek',emoji:'⚽',color:'yellow',duration:45},
{id:'a5',title:'Bygg & lego',emoji:'🧱',color:'purple',duration:60},{id:'a6',title:'Mellis',emoji:'🍎',color:'pink',duration:30},
{id:'a7',title:'Högläsning',emoji:'📚',color:'blue',duration:30},{id:'a8',title:'Fri lek',emoji:'🧸',color:'green',duration:60}]
const freshDay=i=>({id:uid(),label:'',date:'',children:0,staff:[],activities:[]})
const localISO=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const addWeekdays=(iso,count)=>{const [y,m,d]=iso.split('-').map(Number);const date=new Date(y,m-1,d);let left=count;while(left>0){date.setDate(date.getDate()+1);if(date.getDay()!==0&&date.getDay()!==6)left--}return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
const dateForIndex=(iso,index)=>{const [y,m,d]=iso.split('-').map(Number);const out=new Date(y,m-1,d);let left=index;while(left>0){out.setDate(out.getDate()+1);if(out.getDay()!==0&&out.getDay()!==6)left--}return [out.getFullYear(),String(out.getMonth()+1).padStart(2,'0'),String(out.getDate()).padStart(2,'0')].join('-')}
const dayDateLabel=date=>{if(!date)return '';const [y,m,d]=date.split('-').map(Number);return new Intl.DateTimeFormat('sv-SE',{weekday:'long',day:'numeric',month:'long'}).format(new Date(y,m-1,d))}
const dayDisplayName=(day,index)=>day.label?.trim()&&!/^Dag \d+$/i.test(day.label.trim())?day.label.trim():(day.date?dayDateLabel(day.date):'Välj datum')
const initial=()=>{try{const d=JSON.parse(localStorage.getItem('lovplanerare-simple-v1'));if(d?.days?.length)return {...d,library:Array.isArray(d.library)?d.library:starter,days:d.days.map((x,i)=>({...freshDay(i),...x,children:x.children??0,staff:Array.isArray(x.staff)?x.staff:[],activities:Array.isArray(x.activities)?x.activities:[]}))}}catch{}return{days:[],library:starter,activeDay:null}}
function placement(items){
 const sorted=[...items].sort((a,b)=>a.start-b.start||a.duration-b.duration),out=[];
 let group=[],groupEnd=-1;
 const finish=()=>{if(!group.length)return;const ends=[];const assigned=group.map(a=>{let col=ends.findIndex(end=>end<=a.start);if(col<0)col=ends.length;ends[col]=a.start+a.duration;return{...a,col}});assigned.forEach(a=>out.push({...a,total:Math.max(1,ends.length)}));group=[];groupEnd=-1};
 sorted.forEach(a=>{if(group.length&&a.start>=groupEnd)finish();group.push(a);groupEnd=Math.max(groupEnd,a.start+a.duration)});
 finish();return out;
}
export default function App(){
const [data,setData]=useState(initial),[activeId,setActiveId]=useState(data.activeDay||data.days[0]?.id||null),[dayCount,setDayCount]=useState(5),[startDate,setStartDate]=useState(localISO())
const [hoverMinute,setHoverMinute]=useState(null),[dragging,setDragging]=useState(false),[selectedId,setSelectedId]=useState(null)
const [newStaff,setNewStaff]=useState(''),[newActivity,setNewActivity]=useState(''),[showAddActivity,setShowAddActivity]=useState(false)
const day=data.days.find(d=>d.id===activeId)||data.days[0]||null
const selected=day?.activities.find(a=>a.id===selectedId)||null
useEffect(()=>{localStorage.setItem('lovplanerare-simple-v1',JSON.stringify({...data,activeDay:activeId}))},[data,activeId])
useEffect(()=>{if(day&&day.id!==activeId)setActiveId(day.id)},[day,activeId])
const patchDay=fn=>setData(d=>({...d,days:d.days.map(x=>x.id===day?.id?fn(x):x)}))
const placed=useMemo(()=>placement(day?.activities||[]),[day?.activities])
const createDays=()=>{const days=Array.from({length:dayCount},(_,i)=>({...freshDay(i),date:dateForIndex(startDate,i)}));setData(d=>({...d,days}));setActiveId(days[0].id);setSelectedId(null)}
const addDay=()=>{if(data.days.length>=20)return;const previous=data.days[data.days.length-1];const next=freshDay(data.days.length);if(previous?.date)next.date=addWeekdays(previous.date,1);setData(d=>({...d,days:[...d.days,next]}));setActiveId(next.id);setSelectedId(null)}
const getMinute=e=>{const r=e.currentTarget.getBoundingClientRect();return snap(START+((e.clientY-r.top)/HOUR_HEIGHT)*60)}
const addActivity=(item,start)=>{if(!day)return;const a={id:uid(),title:item.title,emoji:item.emoji||'⭐',color:item.color||'green',duration:item.duration||60,start:snap(start),staff:''};patchDay(d=>({...d,activities:[...d.activities,a]}));setSelectedId(a.id)}
const onDrop=e=>{e.preventDefault();const minute=getMinute(e),raw=e.dataTransfer.getData('text/plain');if(!raw)return;try{const p=JSON.parse(raw);if(p.type==='library'){const item=data.library.find(x=>x.id===p.id);if(item)addActivity(item,minute)}else if(p.type==='move')patchDay(d=>({...d,activities:d.activities.map(x=>x.id===p.id?{...x,start:minute}:x)}))}catch{}setHoverMinute(null);setDragging(false)}
const updateSelected=patch=>patchDay(d=>({...d,activities:d.activities.map(x=>x.id===selectedId?{...x,...patch}:x)}))
const addStaff=()=>{const name=newStaff.trim();if(!name||day.staff.includes(name))return;patchDay(d=>({...d,staff:[...d.staff,name]}));setNewStaff('')}
const addOwnActivity=()=>{const title=newActivity.trim();if(!title)return;setData(d=>({...d,library:[...d.library,{id:uid(),title,emoji:'⭐',color:'purple',duration:60}]}));setNewActivity('');setShowAddActivity(false)}
const saveImage=()=>{
 const days=data.days||[];if(!days.length)return;
 const timeW=105,dayW=360,row=54,top=210,width=timeW+days.length*dayW+30,height=top+11*row+65;
 const scale=Math.min(3,12000/width);const canvas=document.createElement('canvas');canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(scale,scale);
 const colors={peach:'#fff0e4',green:'#e8f5e9',blue:'#e9f2ff',yellow:'#fff7d9',purple:'#f1ebff',pink:'#ffedf3'};
 const borders={peach:'#e89b63',green:'#69a978',blue:'#7199d4',yellow:'#d8b94f',purple:'#9c80d2',pink:'#d78ca7'};
 ctx.fillStyle='#f5f8f5';ctx.fillRect(0,0,width,height);
 ctx.fillStyle='#263c2e';ctx.font='900 38px Nunito,Arial';ctx.fillText(data.holidayTitle||'Lovplanering',35,52);
 ctx.fillStyle='#647568';ctx.font='700 18px Nunito,Arial';ctx.fillText(days.length+' dagar · Alla dagar visas bredvid varandra',37,83);
 days.forEach((d,index)=>{
  const x=timeW+index*dayW;
  ctx.fillStyle=d.redDay?'#fff0f0':'#fff';ctx.fillRect(x,100,dayW-5,top-100);
  if(d.redDay){ctx.fillStyle='rgba(220,55,55,.10)';ctx.fillRect(x,100,dayW-5,top-100);}
  ctx.fillStyle='#263c2e';ctx.font='900 22px Nunito,Arial';ctx.fillText((index+1)+'. '+dayDisplayName(d,index),x+12,130,dayW-25);
  ctx.fillStyle='#647568';ctx.font='700 13px Nunito,Arial';ctx.fillText('Barn: '+(Number(d.children)||0),x+12,151,dayW-25);
  ctx.fillText('Personal: '+((d.staff||[]).join(', ')||'Ej angiven'),x+12,170,dayW-25);
  if(d.redDay){ctx.fillStyle='#a52e2e';ctx.font='900 14px Nunito,Arial';ctx.fillText('RÖD DAG',x+12,190);}
 });
 const gridTop=top;
 ctx.fillStyle='#fff';ctx.fillRect(timeW,gridTop,days.length*dayW,11*row);
 days.forEach((d,index)=>{if(d.redDay){ctx.fillStyle='rgba(220,55,55,.10)';ctx.fillRect(timeW+index*dayW,gridTop,dayW,11*row);}});
 for(let i=0;i<=11;i++){
  const y=gridTop+i*row;ctx.strokeStyle='#dfe8e0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(timeW,y);ctx.lineTo(timeW+days.length*dayW,y);ctx.stroke();
  if(i<11){ctx.fillStyle='#738278';ctx.font='700 15px Nunito,Arial';ctx.fillText(clock(START+i*60),22,y+5);}
 }
 for(let i=0;i<=days.length;i++){
  const x=timeW+i*dayW;ctx.strokeStyle='#dfe8e0';ctx.beginPath();ctx.moveTo(x,100);ctx.lineTo(x,gridTop+11*row);ctx.stroke();
 }
 days.forEach((d,index)=>{
  const dayX=timeW+index*dayW;
  placement(d.activities||[]).forEach(a=>{
   const x=dayX+(a.col/a.total)*dayW+5,y=gridTop+((a.start-START)/60)*row+3,bw=dayW/a.total-10,bh=Math.max(32,(a.duration/60)*row-6);
   ctx.fillStyle=colors[a.color]||'#e8f5e9';ctx.strokeStyle=borders[a.color]||'#69a978';ctx.lineWidth=2;
   ctx.beginPath();ctx.roundRect(x,y,bw,bh,9);ctx.fill();ctx.stroke();
   ctx.fillStyle='#263c2e';ctx.font='900 15px Nunito,Arial';ctx.fillText((a.emoji||'')+' '+a.title,x+8,y+20,Math.max(30,bw-16));
   ctx.fillStyle='#52665a';ctx.font='700 12px Nunito,Arial';
   ctx.fillText(clock(a.start)+'–'+clock(a.start+a.duration)+(a.staff?' · '+a.staff:''),x+8,y+Math.min(bh-5,39),Math.max(25,bw-16));
  });
 });
 const link=document.createElement('a');
 link.download='lovplanering-'+(data.holidayTitle||'hela-lovet').toLowerCase().replace(/[^a-z0-9åäö-]+/g,'-')+'.png';
 link.href=canvas.toDataURL('image/png');link.click();
}
if(!data.days.length)return <div className="app setupPage"><div className="setupCard"><div className="logoMark">📋</div><p className="kicker">LOVPLANERAREN</p><h1>Nu planerar vi lovet!</h1><p className="lead">När börjar lovplaneringen och hur många dagar ska ni planera?</p><label className="setupDateField"><span>Första dagen</span><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)}/></label><div className="numberPicker"><button aria-label="Minska antal dagar" onClick={()=>setDayCount(n=>Math.max(1,n-1))}><Minus/></button><strong>{dayCount}</strong><button aria-label="Öka antal dagar" onClick={()=>setDayCount(n=>Math.min(20,n+1))}><Plus/></button></div><p className="helper">📅 Vardagar skapas automatiskt – helger hoppas över. Välj mellan 1 och 20 dagar.</p><button className="bigPrimary" onClick={createDays}>Skapa {dayCount} dagar <ChevronRight/></button></div></div>
return <div className="app">
<header className="topbar"><div className="brand"><span>📋</span><b>Lovplaneraren</b></div><div className="topRight"><span className="saved"><Check size={16}/> Sparas automatiskt</span><button className="printButton" onClick={saveImage}><ImageDown size={18}/> Spara som bild</button><button className="printButton printOnly" onClick={()=>window.print()}><Printer size={18}/> Skriv ut</button></div></header>
<div className="dayTabs"><div className="dayTabsLabel"><CalendarDays size={19}/><b>Välj dag</b></div><div className="dayTabList">{data.days.map((d,i)=><button key={d.id} className={d.id===day.id?'dayTab active':'dayTab'} onClick={()=>{setActiveId(d.id);setSelectedId(null)}}><span>{dayDisplayName(d,i)}</span><small>{d.activities.length?d.activities.length+' aktiviteter':'Planera dag'}</small></button>)}</div><button className="addDayButton" onClick={addDay} disabled={data.days.length>=20}><Plus size={17}/> Lägg till dag</button><button className="resetDays" onClick={()=>{if(confirm('Vill ni börja om och välja antal dagar igen?')){setData(d=>({...d,days:[]}));setActiveId(null)}}}>Ändra antal dagar</button></div>
<main className="workspace"><section className="mainColumn"><div className="timelineCard"><div className="timelineHeader"><div><Clock3 size={20}/><b>Dagens tider</b>{day.redDay&&<span className="redDayBadge">🔴 RÖD DAG</span>}</div><div className="timelineHeaderActions"><button className={day.redDay?"redDayToggle active":"redDayToggle"} onClick={()=>patchDay(d=>({...d,redDay:!d.redDay}))}>{day.redDay?"✓ Röd dag markerad":"＋ Markera röd dag"}</button><span>07:00–18:00</span></div></div><section className="settingsStrip"><div className="pageTitle compactPageTitle"><label className="headingField"><span>Lovets namn</span><input className="holidayTitleInput" aria-label="Rubrik för hela lovet" value={data.holidayTitle||""} onChange={e=>setData(d=>({...d,holidayTitle:e.target.value}))} placeholder="T.ex. Jullovet"/></label><label className="headingField"><span>Eget namn</span><input id="dayHeading" className="dayHeadingInput" value={day.label||""} onChange={e=>patchDay(d=>({...d,label:e.target.value}))} placeholder={day.date?dayDateLabel(day.date):"Valfritt"}/></label></div>
<div className="dayInfoBar"><section className="dayInfoCard"><div className="dayInfoTitle"><span className="dayInfoIcon childrenIcon">🧒</span><div><h2>Hur många barn?</h2><p>Antal anmälda idag</p></div></div><div className="childrenInput"><input aria-label="Antal anmälda barn" type="number" min="0" step="1" inputMode="numeric" value={day.children??""} onChange={e=>patchDay(d=>({...d,children:e.target.value===""?"":Math.max(0,Math.floor(Number(e.target.value)||0))}))}/><span>barn</span></div></section>
<section className="dayInfoCard"><div className="dayInfoTitle"><span className="dayInfoIcon staffIcon">👩‍🏫</span><div><h2>Personal som jobbar</h2><p>{day.staff.length} personer idag</p></div></div><div className="staffList">{day.staff.map(name=><div className="staffChip" key={name}><UserRound size={16}/><span>{name}</span><button aria-label={'Ta bort '+name} onClick={()=>patchDay(d=>({...d,staff:d.staff.filter(x=>x!==name),activities:d.activities.map(a=>a.staff===name?{...a,staff:''}:a)}))}><X size={15}/></button></div>)}</div><div className="addStaff"><input value={newStaff} onChange={e=>setNewStaff(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addStaff()} placeholder="Skriv personalens namn"/><button onClick={addStaff}><Plus/></button></div></section></div></section><div className="scheduleBody"><div className="timelineScroll"><div className="timeline"><div className="hourLabels">{Array.from({length:12},(_,i)=><div className="hourLabel" key={i} style={{top:i*HOUR_HEIGHT}}>{clock(START+i*60)}</div>)}</div><div className={day.redDay?"trackArea redDayTrack":"trackArea"} onDragOver={e=>{e.preventDefault();setDragging(true);setHoverMinute(getMinute(e))}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHoverMinute(null)}} onDrop={onDrop}>
{Array.from({length:12},(_,i)=><div key={i} className="hourLine" style={{top:i*HOUR_HEIGHT}}/>)}
{placed.map(a=><div key={a.id} draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',JSON.stringify({type:'move',id:a.id}));e.dataTransfer.effectAllowed='move';setDragging(true)}} onDragEnd={()=>{setDragging(false);setHoverMinute(null)}} onClick={()=>setSelectedId(a.id)} className={'timeBlock '+a.color+(a.duration<=30?' shortBlock':'')+(selectedId===a.id?' chosen':'')} style={{top:((a.start-START)/60)*HOUR_HEIGHT,height:Math.max(18,(a.duration/60)*HOUR_HEIGHT-3),left:'calc('+(a.col*100/a.total)+'% + 5px)',width:'calc('+(100/a.total)+'% - 10px)'}} title="Dra för att flytta aktiviteten"><span className="blockEmoji">{a.emoji}</span><span className="blockText"><b>{a.title}</b><small>{clock(a.start)}–{clock(a.start+a.duration)}</small>{a.staff&&<small className="blockStaff">👤 {a.staff}</small>}</span><span className="blockGrip">⠿</span></div>)}
{dragging&&hoverMinute!==null&&<div className="dropPreview" style={{top:((hoverMinute-START)/60)*HOUR_HEIGHT}}><span>{clock(hoverMinute)}</span></div>}
{!day.activities.length&&<div className="emptyTimeline"><span>👇</span><b>Dra hit en aktivitet</b><small>Välj en färgglad byggkloss till höger</small></div>}
</div></div></div>
<div className="scheduleLibrary"><section className="sideCard activityLibrary activityShelf"><div className="libraryHeading"><div><h2>🧩 Välj aktivitet</h2><p>Dra en byggkloss till önskad tid i schemat</p></div><span>👇</span></div><div className="activityTiles">{data.library.map(item=><div className={'activityTile '+item.color} key={item.id} draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',JSON.stringify({type:'library',id:item.id}));e.dataTransfer.effectAllowed='copy';setDragging(true)}} onDragEnd={()=>{setDragging(false);setHoverMinute(null)}} onClick={()=>addActivity(item,day.activities.length?Math.max(...day.activities.map(a=>a.start+a.duration)):START)}><span className="tileEmoji">{item.emoji}</span><b>{item.title}</b><small>{item.duration} min</small></div>)}</div>{showAddActivity?<div className="newActivityForm"><input autoFocus value={newActivity} onChange={e=>setNewActivity(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addOwnActivity()} placeholder="Vad ska aktiviteten heta?"/><button onClick={addOwnActivity}><Check/></button><button className="cancelAdd" onClick={()=>setShowAddActivity(false)}><X/></button></div>:<button className="addActivityButton" onClick={()=>setShowAddActivity(true)}><Plus/> Lägg till egen aktivitet</button>}</section></div></div></div>
</section><aside className="sideColumn"></aside></main>
{selected&&<div className="activityModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setSelectedId(null)}}>
<section className="activityModal" role="dialog" aria-modal="true" aria-label="Ändra aktivitet">
<div className="editHeading"><h2>Ändra aktivitet</h2><button aria-label="Stäng" onClick={()=>setSelectedId(null)}><X/></button></div>
<div className="selectedName"><span>{selected.emoji}</span><b>{selected.title}</b></div>
<label>Starttid<input type="time" step="900" value={clock(selected.start)} onChange={e=>{const[h,m]=e.target.value.split(':').map(Number);updateSelected({start:snap(h*60+m)})}}/></label>
<label>Hur länge?<select value={selected.duration} onChange={e=>updateSelected({duration:Number(e.target.value)})}>{[15,30,45,60,90,120,150,180,240].map(n=><option key={n} value={n}>{n<60?n+' minuter':n/60+' timme'+(n>60?'r':'')}</option>)}</select></label>
<label>Ansvarig personal<select value={selected.staff||''} onChange={e=>updateSelected({staff:e.target.value})}><option value="">Välj personal</option>{day.staff.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
<div className="activityModalActions"><button className="doneActivity" onClick={()=>setSelectedId(null)}><Check size={18}/> Klar</button><button className="deleteActivity" onClick={()=>{patchDay(d=>({...d,activities:d.activities.filter(a=>a.id!==selected.id)}));setSelectedId(null)}}><Trash2 size={17}/> Ta bort</button></div>
</section></div>}
</div>
}
