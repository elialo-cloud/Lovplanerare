import { useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from './supabaseClient.js'
import { Plus, Minus, Trash2, ChevronRight, CalendarDays, Clock3, UserRound, Check, X, ImageDown, Pencil, AlertTriangle, Undo2, Redo2 } from 'lucide-react'
import {
  START, HOUR_HEIGHT, uid, clock, snap, fitActivityTime,
  addWeekdays, dateForIndex, isValidISODate, resizePlanDays, dayDateLabel, dayDisplayName, dayWeekNumber, getSwedishCalendarInfo,
  placement, normalizeStoredData
} from './logic.js'

const emojiGroups=[
 {name:'Skapa & pyssla',keywords:'skapa pyssel hantverk kreativitet',items:'🎨 🖍️ 🖌️ ✏️ 🖊️ 📝 📐 📏 ✂️ 🧵 🪡 🧶 🧩 🪄 🖼️ 🏺 🧸 🎭 🎬 🎪'},
 {name:'Sport & rörelse',keywords:'sport idrott träning rörelse',items:'⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🏓 🏸 🥅 🥊 🥋 🛹 🛼 ⛸️ 🎿 🏂 🏋️ 🤸 🤾 🏃 🚴 🧘 🪁'},
 {name:'Utomhus & natur',keywords:'ute skog natur väder',items:'🌳 🌲 🌴 🌵 🌿 ☘️ 🍀 🌱 🌷 🌻 🌼 🌸 🌺 🪻 🍄 🌞 🌤️ ⛅ 🌈 ☁️ ❄️ ⛄ 🌊 🏕️ 🏖️ 🏞️ 🏔️ 🪨 🌍'},
 {name:'Djur',keywords:'djur husdjur bondgård',items:'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦉 🦋 🐝 🐞 🐢 🐍 🦖 🦕 🐬 🐳 🦈 🐙 🦀 🐌 🐛 🐾'},
 {name:'Mat & fika',keywords:'mat lunch mellis fika frukt',items:'🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍒 🍑 🥭 🍍 🥝 🍅 🥑 🥕 🌽 🥒 🥦 🥨 🥐 🍞 🧀 🥚 🍳 🥞 🧇 🥪 🌮 🍕 🍝 🍿 🍪 🍩 🧁 🎂 🍰 🍫 🍬 🍭 🥤 🧃 ☕'},
 {name:'Musik & scen',keywords:'musik dans sång teater',items:'🎵 🎶 🎤 🎧 🎼 🎹 🥁 🪇 🎷 🎺 🪗 🎸 🪕 🎻 💃 🕺 🩰 🎭 🎬 🎟️'},
 {name:'Spel & lek',keywords:'spel brädspel kort leksak',items:'🎲 🃏 🎴 ♟️ 🧩 🪀 🪁 🧸 🪅 🎯 🎳 🪃 🏹 🧱 🪜 🪆 🪄 🎮 🕹️'},
 {name:'Utflykt & fordon',keywords:'resa utflykt transport',items:'🚗 🚕 🚌 🚎 🚓 🚑 🚒 🚐 🚚 🚲 🛴 🚂 🚆 🚇 ✈️ 🚀 🚁 ⛵ 🚤 🛶 🗺️ 🧭 🎒 🧳'},
 {name:'Bygg & upptäck',keywords:'bygga bygglek teknik upptäck forskning',items:'🧱 🏗️ 🛠️ 🔧 ⚙️ 🔩 🧪 🔬 🔭 🧲 💡 🔦 🪛 🪚 🧰 🤖 🦾 🖥️ 💻 📱 🔋'},
 {name:'Böcker & lärande',keywords:'läsa skola bibliotek lärande',items:'📚 📖 📕 📗 📘 📙 📓 📔 🔖 📰 ✉️ 🖍️ ✏️ 🧮 🔢 🔤 💬 🗣️ 🧠 💭'},
 {name:'Högtider & känslor',keywords:'jul påsk födelsedag fest känslor',items:'🎄 🎅 🤶 🎁 🎉 🎊 🎈 🥳 🎂 🕯️ 🧨 ❤️ 🧡 💛 💚 💙 💜 🤍 🩷 ⭐ 🌟 ✨ 💖'}
]

const normalizeEmojiText=value=>String(value||'').toLocaleLowerCase('sv-SE').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const suggestActivityEmoji=title=>{
 const value=normalizeEmojiText(title).trim()
 if(!value)return ''
 const rules=[
  [['pärlplatta','parlplatta','pärlor','parlor'],'🟡'],
  [['fotboll','fotbollslek','straff'],'⚽'],[['basketboll','basket'],'🏀'],[['tennis'],'🎾'],[['hockey'],'🏒'],[['innebandy'],'🏑'],[['simning','simma','badlek','bada','vattenlek'],'🏊'],[['cykla','cykling'],'🚴'],[['skidor','pulka','snowboard'],'⛷️'],[['hinderbana','gympa','gymnastik','rörelselek'],'🤸'],
  [['disco'],'🪩'],[['dansa','dans'],'💃'],[['musik','instrument'],'🎵'],[['sång','sjunga','karaoke'],'🎤'],[['teater','rollspel'],'🎭'],[['film','bio'],'🎬'],
  [['måla','rita','teckna','skapande','pyssel','hantverk','klippa','klistra'],'🎨'],[['lego','bygga','bygglek','konstruktion','koja'],'🧱'],[['experiment','forskning','upptäck'],'🧪'],
  [['skog','natur','promenad','vandring','utelek','utomhus'],'🌲'],[['utflykt','bussresa'],'🚌'],[['lekpark','lekplats'],'🛝'],[['bondgård','hund','katt','häst','djur'],'🐾'],
  [['baka','bakning','kaka','muffins'],'🧁'],[['mellis','fika','frukt','mat','lunch','matlagning'],'🍎'],[['läsa','bok','högläsning','bibliotek'],'📚'],[['brädspel','kortspel','spel'],'🎲'],[['docka','gosedjur','nalle'],'🧸'],
  [['jul','lucia'],'🎄'],[['påsk'],'🐣'],[['halloween'],'🎃'],[['fest','kalas','födelsedag'],'🎉'],[['odla','plantera','trädgård'],'🌱']
 ]
 const match=rules.find(([words])=>words.some(word=>value.includes(normalizeEmojiText(word))))
 return match?.[1]||''
}

const starter=[
  {id:'a1',title:'Skapande',emoji:'🎨',color:'peach',duration:60},
  {id:'a2',title:'Utelek',emoji:'🌳',color:'green',duration:60},
  {id:'a3',title:'Utflykt',emoji:'🚌',color:'blue',duration:120},
  {id:'a4',title:'Rörelselek',emoji:'⚽',color:'yellow',duration:45},
  {id:'a5',title:'Bygg & lego',emoji:'🧱',color:'purple',duration:60},
  {id:'a6',title:'Mellis',emoji:'🍎',color:'pink',duration:30},
  {id:'a7',title:'Högläsning',emoji:'📚',color:'blue',duration:30},
  {id:'a8',title:'Fri lek',emoji:'🧸',color:'green',duration:60}
]

const sameValue=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const assignedStaff=value=>Array.isArray(value)?value.filter(name=>typeof name==='string'&&name.trim()):typeof value==='string'&&value.trim()?[value.trim()]:[]
const mergeConcurrent=(base,local,remote)=>{
 if(sameValue(local,base))return remote
 if(sameValue(remote,base))return local
 if(Array.isArray(base)&&Array.isArray(local)&&Array.isArray(remote)){
  const keyed=[...base,...local,...remote]
  if(keyed.length&&keyed.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&x.id)){
   const bm=new Map(base.map(x=>[x.id,x])),lm=new Map(local.map(x=>[x.id,x])),rm=new Map(remote.map(x=>[x.id,x]))
   const order=[...remote.map(x=>x.id),...local.map(x=>x.id).filter(id=>!rm.has(id))]
   return [...new Set(order)].flatMap(id=>{
    const b=bm.get(id),l=lm.get(id),r=rm.get(id)
    if(!b)return l&&r?[mergeConcurrent({},l,r)]:l?[l]:r?[r]:[]
    if(!l)return sameValue(r,b)?[]:[r]
    if(!r)return sameValue(l,b)?[]:[l]
    return [mergeConcurrent(b,l,r)]
   })
  }
  return remote
 }
 if(base&&local&&remote&&typeof base==='object'&&typeof local==='object'&&typeof remote==='object'&&!Array.isArray(base)&&!Array.isArray(local)&&!Array.isArray(remote)){
  const out={}
  for(const key of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
   const b=base[key],l=local[key],r=remote[key]
   if(!(key in local)){if(!(key in base)||!sameValue(r,b))out[key]=r;continue}
   if(!(key in remote)){if(!(key in base)||!sameValue(l,b))out[key]=l;continue}
   out[key]=mergeConcurrent(b,l,r)
  }
  return out
 }
 return remote
}
const freshDay=()=>({id:uid(),label:'',date:'',children:0,staff:[],activities:[]})
const sharedPlanData=value=>{const normalized=normalizeStoredData(value,starter);const {activeDay,...shared}=normalized;return shared}
const keepLocalDay=(loaded,currentId)=>loaded.days.some(d=>d.id===currentId)?currentId:(loaded.days[0]?.id||null)
const localISO=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const initial=()=>{
  try{
    const saved=localStorage.getItem('lovplanerare-simple-v1')
    if(saved)return normalizeStoredData(JSON.parse(saved),starter)
  }catch{}
  return normalizeStoredData(null,starter)
}
export default function App(){
const [data,setDataState]=useState(initial),[activeId,setActiveId]=useState(data.activeDay||data.days[0]?.id||null),[dayCount,setDayCount]=useState(5),[startDate,setStartDate]=useState(localISO()),[storageError,setStorageError]=useState(false),[creatingPlan,setCreatingPlan]=useState(false),[resizingDays,setResizingDays]=useState(false)
const [activityDraft,setActivityDraft]=useState(null)
const [hoverMinute,setHoverMinute]=useState(null),[dragging,setDragging]=useState(false),[dragVisual,setDragVisual]=useState(null),[selectedId,setSelectedId]=useState(null)
const [newStaff,setNewStaff]=useState(''),[newActivity,setNewActivity]=useState(''),[suggestedEmoji,setSuggestedEmoji]=useState(''),[newActivityEmoji,setNewActivityEmoji]=useState(''),[emojiSearch,setEmojiSearch]=useState(''),[showAddActivity,setShowAddActivity]=useState(false),[imagePreview,setImagePreview]=useState(''),[imageFilename,setImageFilename]=useState('lovplanering.png'),[previewZoom,setPreviewZoom]=useState(100),[downloadMessage,setDownloadMessage]=useState(''),[pinError,setPinError]=useState('')
const [cloudError,setCloudError]=useState(''),[showCopyMenu,setShowCopyMenu]=useState(false),[copyTargetId,setCopyTargetId]=useState(''),[showEditDay,setShowEditDay]=useState(false),[editDayLabel,setEditDayLabel]=useState(''),[editDayDate,setEditDayDate]=useState(''),[editDayId,setEditDayId]=useState(null)
const [childrenError,setChildrenError]=useState(''),[activityNameError,setActivityNameError]=useState('')
const [plans,setPlans]=useState([]),[activePlanId,setActivePlanId]=useState(null),[planName,setPlanName]=useState(''),[cloudReady,setCloudReady]=useState(false),[cloudStatus,setCloudStatus]=useState('Ansluter...'),[confirmDialog,setConfirmDialog]=useState(null),[pinDialog,setPinDialog]=useState(false),[pinValue,setPinValue]=useState(''),[dayDateError,setDayDateError]=useState('')
const dirtyRef=useRef(false),versionRef=useRef(null),skipSaveRef=useRef(false),savingRef=useRef(false),realtimeConnectedRef=useRef(false),pendingRemoteRef=useRef(null)
const historyRef=useRef({past:[],future:[]}),previousPlanRef=useRef(null),newPlanDraftRef=useRef(false),creatingPlanRef=useRef(false),deleteTargetRef=useRef(null)
const persistHistory=(planId,history)=>{if(!planId)return;try{localStorage.setItem('lovplanerare-history-v1:'+planId,JSON.stringify({past:history.past.slice(-12),future:history.future.slice(-12)}))}catch{}};
const restoreHistory=planId=>{try{const saved=JSON.parse(localStorage.getItem('lovplanerare-history-v1:'+planId)||'null');historyRef.current={past:Array.isArray(saved?.past)?saved.past.slice(-12):[],future:Array.isArray(saved?.future)?saved.future.slice(-12):[]}}catch{historyRef.current={past:[],future:[]}}};
const setData=updater=>{const current=dataRef.current;const next=typeof updater==='function'?updater(current):updater;if(next!==current){historyRef.current.past.push(current);if(historyRef.current.past.length>12)historyRef.current.past.shift();historyRef.current.future=[];persistHistory(activePlanIdRef.current,historyRef.current);dataRef.current=next;setDataState(next)}}
const replaceData=(next,{resetHistory=true}={})=>{if(resetHistory)historyRef.current={past:[],future:[]};dataRef.current=next;setDataState(next)}
const undo=()=>{const history=historyRef.current;if(!history.past.length)return;history.future.push(dataRef.current);const previous=history.past.pop();persistHistory(activePlanIdRef.current,history);dirtyRef.current=true;dataRef.current=previous;setDataState(previous);setCloudStatus('Ångrar ändring…')}
const redo=()=>{const history=historyRef.current;if(!history.future.length)return;history.past.push(dataRef.current);const next=history.future.pop();persistHistory(activePlanIdRef.current,history);dirtyRef.current=true;dataRef.current=next;setDataState(next);setCloudStatus('Gör om ändring…')}
const activePlanIdRef=useRef(activePlanId),dataRef=useRef(data),activeIdRef=useRef(activeId),planNameRef=useRef(planName)
activePlanIdRef.current=activePlanId;dataRef.current=data;activeIdRef.current=activeId;planNameRef.current=planName
const touchDragRef=useRef(null),suppressClickRef=useRef(false),trackAreaRef=useRef(null),baselineRef=useRef(null)
useEffect(()=>{
 let lastPoint=null,raf=0;
 const finish=(e,cancelled=false)=>{
  const drag=touchDragRef.current;if(!drag)return;
  const el=trackAreaRef.current,r=el?.getBoundingClientRect();
  const inside=!!(r&&e&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);
  let handled=false;
  if(!cancelled){
   if(drag.moved&&inside){
    const minute=snap(START+((e.clientY-r.top)/HOUR_HEIGHT)*60);
    if(drag.type==='library'){
     const item=dataRef.current.library.find(x=>x.id===drag.id);
     if(item){const times=fitActivityTime(minute,item.duration||60);const a={id:uid(),libraryId:item.id,title:item.title,emoji:item.emoji||'⭐',color:item.color||'green',...times,staff:[]};setData(d=>({...d,days:d.days.map(x=>x.id===activeIdRef.current?{...x,activities:[...x.activities,a]}:x)}));handled=true}
    }else if(drag.type==='move'){
     setData(d=>({...d,days:d.days.map(x=>x.id===activeIdRef.current?{...x,activities:x.activities.map(a=>a.id===drag.id?{...a,...fitActivityTime(minute,a.duration)}:a)}:x)}));handled=true;
    }
   }else if(!drag.moved){
    if(drag.type==='library'){
     const item=dataRef.current.library.find(x=>x.id===drag.id);
     const currentDay=dataRef.current.days.find(x=>x.id===activeIdRef.current);
     if(item){addActivity(item,currentDay?.activities.length?Math.max(...currentDay.activities.map(a=>a.start+a.duration)):START);handled=true}
    }else if(drag.type==='move'){setSelectedId(drag.id);handled=true}
   }
  }
  touchDragRef.current=null;lastPoint=null;setDragVisual(null);
  if(raf)cancelAnimationFrame(raf);raf=0;
  if(handled){suppressClickRef.current=true;window.setTimeout(()=>{suppressClickRef.current=false},400)}
  setDragging(false);setHoverMinute(null);
 };
 const autoScroll=()=>{
  raf=0;const drag=touchDragRef.current,p=lastPoint;if(!drag||!p)return;
  const target=trackAreaRef.current?.getBoundingClientRect();
  if(target&&p.x>=target.left&&p.x<=target.right&&p.y>=target.top&&p.y<=target.bottom){
   setHoverMinute(snap(START+((p.y-target.top)/HOUR_HEIGHT)*60));return;
  }
  const edge=88;let delta=0;
  if(p.y<edge&&window.scrollY>0)delta=-Math.max(5,Math.round((edge-p.y)*.22));
  else if(p.y>window.innerHeight-edge)delta=Math.max(5,Math.round((p.y-(window.innerHeight-edge))*.22));
  if(delta){window.scrollBy(0,delta);raf=requestAnimationFrame(autoScroll)}
 };
 const move=e=>{
  const drag=touchDragRef.current;if(!drag)return;
  lastPoint={x:e.clientX,y:e.clientY};
  setDragVisual(v=>v?{...v,x:e.clientX,y:e.clientY}:v);
  if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>7)drag.moved=true;
  if(drag.moved&&!raf)raf=requestAnimationFrame(autoScroll);
  const el=trackAreaRef.current;if(!el)return;
  const r=el.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){setHoverMinute(null);return}
  setHoverMinute(snap(START+((e.clientY-r.top)/HOUR_HEIGHT)*60));
 };
 const up=e=>finish(e,false);
 const cancel=e=>finish(e,true);
 window.addEventListener('pointermove',move,{passive:true});
 window.addEventListener('pointerup',up);
 window.addEventListener('pointercancel',cancel);
 return ()=>{
  window.removeEventListener('pointermove',move);
  window.removeEventListener('pointerup',up);
  window.removeEventListener('pointercancel',cancel);
  if(raf)cancelAnimationFrame(raf);
 };
},[])
const day=data.days.find(d=>d.id===activeId)||data.days[0]||null
const storedSelected=day?.activities.find(a=>a.id===selectedId)||null
const selected=activityDraft&&activityDraft.id===storedSelected?.id?activityDraft:storedSelected
const openActivityEditor=id=>{const activity=day?.activities.find(a=>a.id===id);if(activity){setActivityNameError('');setActivityDraft({...activity,staff:assignedStaff(activity.staff)});setSelectedId(id)}}
const availableStaff=day?.staff||[]
const emojiLabels={
 '🎨':'måla rita färg konst skapande','🖍️':'krita rita färglägg','✂️':'sax klippa pyssel','🧵':'sy garn textil',
 '⚽':'fotboll boll sport','🏀':'basket basketboll','🎾':'tennis','🏐':'volleyboll','🏓':'pingis bordtennis','🏸':'badminton','🥅':'mål sport',
 '🏊':'simma simning bada','🚴':'cykla cykling','⛷️':'skidor skidåkning','🏂':'snowboard','🤸':'gymnastik rörelse','🛹':'skateboard',
 '🌳':'träd natur skog','🌲':'gran skog natur','🌻':'solros blomma','🌼':'blomma','🍄':'svamp','🌞':'sol','❄️':'snö vinter',
 '🐶':'hund valp','🐱':'katt','🐭':'mus','🐹':'hamster','🐰':'kanin','🦊':'räv','🐻':'björn','🐼':'panda','🐻‍❄️':'isbjörn','🐨':'koala','🐯':'tiger','🦁':'lejon','🐮':'ko kalv','🐷':'gris','🐸':'groda','🐵':'apa','🐔':'höna kyckling','🐧':'pingvin','🐦':'fågel','🦆':'anka','🦉':'uggla','🦋':'fjäril','🐝':'bi','🐞':'nyckelpiga','🐢':'sköldpadda','🐍':'orm','🦖':'dinosaurie','🦕':'dinosaurie','🐬':'delfin','🐳':'val','🦈':'haj','🐙':'bläckfisk','🦀':'krabba','🐌':'snigel','🐛':'larv','🐾':'tass djur',
 '🍎':'äpple frukt mat','🍓':'jordgubbe bär','🍌':'banan frukt','🍕':'pizza mat','🍪':'kaka kaka fika','🧁':'muffins bakning fika','🍰':'tårta fika',
 '🎵':'musik sång','🎤':'mikrofon sjunga karaoke','🎸':'gitarr musik','🥁':'trummor musik','💃':'dans dansa','🎭':'teater drama',
 '🎲':'spel tärning','🧩':'pussel spel','🎮':'tv-spel dataspel','🧸':'nalle gosedjur','🎯':'dart mål',
 '🚗':'bil fordon','🚌':'buss utflykt','🚲':'cykel','✈️':'flygplan resa','🏕️':'camping tält','🗺️':'karta utflykt',
 '🧱':'lego bygga bygglek','🛠️':'verktyg bygga','🧪':'experiment kemi','🔬':'mikroskop forskning','🤖':'robot teknik',
 '📚':'böcker läsa bibliotek','📖':'bok läsa','✏️':'penna skriva','🧮':'räkna matte',
 '🎄':'jul gran','🎅':'tomte jul','🎁':'present paket','🎉':'fest kalas','🎈':'ballong kalas','🎂':'tårta födelsedag','🎃':'pumpa halloween'
};
const visibleEmojiGroups=emojiGroups.map(group=>{
 const query=normalizeEmojiText(emojiSearch.trim());
 const items=group.items.split(' ').filter(Boolean);
 const categoryTerms=normalizeEmojiText(group.keywords).split(/\s+/).filter(Boolean);
 const isCategorySearch=!query||normalizeEmojiText(group.name)===query||categoryTerms.includes(query);
 const matches=isCategorySearch?items:items.filter(emoji=>normalizeEmojiText(emojiLabels[emoji]||'').includes(query));
 return {...group,items:matches.join(' ')};
}).filter(group=>group.items.length>0)
const dayCalendar=getSwedishCalendarInfo(day?.date)
const dayIsRed=!!day?.redDay||dayCalendar.isRedDay
useEffect(()=>{
 let cancelled=false
 const load=async()=>{
  setCloudReady(false);setCloudStatus('Hämtar sparade lov...')
  const {data:rows,error}=await supabase.from('saved_plans').select('*').order('updated_at',{ascending:false})
  if(cancelled)return
  if(error){setCloudStatus('Molnsparning kunde inte ansluta');setCloudError(error.message);return}
  if(rows?.length){
   setPlans(rows);let rememberedPlanId='';try{rememberedPlanId=localStorage.getItem('lovplanerare-active-plan-v1')||''}catch{}const chosen=rows.find(row=>row.id===rememberedPlanId)||rows[0];versionRef.current=chosen.updated_at||null;dirtyRef.current=false;setActivePlanId(chosen.id);setPlanName(chosen.name)
   const loaded=sharedPlanData(chosen.data);baselineRef.current=loaded;restoreHistory(chosen.id);replaceData(loaded,{resetHistory:false});setActiveId(keepLocalDay(loaded,activeIdRef.current))
  }else{
   const local=sharedPlanData(initial());baselineRef.current=local;const name=local.holidayTitle?.trim()||'Mitt första lov'
   const {data:created,error:createError}=await supabase.from('saved_plans').insert({name,data:local}).select().single()
   if(cancelled)return
   if(createError){setCloudStatus('Kunde inte skapa första lovet');setCloudError(createError.message);return}
   setPlans([created]);baselineRef.current=local;versionRef.current=created.updated_at||null;dirtyRef.current=false;setActivePlanId(created.id);setPlanName(created.name);replaceData(local);setActiveId(keepLocalDay(local,activeIdRef.current))
  }
  setCloudReady(true);setCloudStatus('Sparas i molnet')
 }
 load()
 return ()=>{cancelled=true}
},[])
useEffect(()=>{if(!cloudReady||!activePlanId)return;try{localStorage.setItem('lovplanerare-active-plan-v1',activePlanId)}catch{}},[cloudReady,activePlanId])
useEffect(()=>{setChildrenError('')},[activeId])
useEffect(()=>{
 if(!cloudReady)return
 const channel=supabase.channel('lovplanerare-saved-plans')
  .on('postgres_changes',{event:'*',schema:'public',table:'saved_plans'},payload=>{
   const row=payload.new
   if(payload.eventType==='INSERT'&&row?.id){
    setPlans(current=>current.some(p=>p.id===row.id)?current:[row,...current])
    return
   }
   if(payload.eventType==='UPDATE'&&row?.id){
    setPlans(current=>current.map(p=>p.id===row.id?row:p))
    if(row.id!==activePlanIdRef.current)return
    if(row.updated_at===versionRef.current)return
    if(savingRef.current){const pending=pendingRemoteRef.current;if(!pending||String(row.updated_at)>String(pending.updated_at))pendingRemoteRef.current=row;return}
    const localData=sharedPlanData(dataRef.current)
    const currentName=planNameRef.current.trim()||'Nytt lov'
    const sameAsLocal=row.name===currentName&&JSON.stringify(sharedPlanData(row.data))===JSON.stringify(localData)
    if(sameAsLocal){baselineRef.current=sharedPlanData(row.data);versionRef.current=row.updated_at||null;dirtyRef.current=false;return}
    if(dirtyRef.current){
     const remoteData=sharedPlanData(row.data)
     const merged=mergeConcurrent(baselineRef.current||localData,localData,remoteData)
     baselineRef.current=remoteData
     versionRef.current=row.updated_at||null
     setCloudError('')
     setCloudStatus('Live – ändringar från en annan enhet synkade')
     replaceData(merged,{resetHistory:false})
     return
    }
    versionRef.current=row.updated_at||null
    skipSaveRef.current=true
    const loaded=sharedPlanData(row.data)
    baselineRef.current=loaded
    setPlanName(row.name);replaceData(loaded,{resetHistory:false});setActiveId(keepLocalDay(loaded,activeIdRef.current))
    setCloudStatus('Uppdaterat från en annan person')
    return
   }
   if(payload.eventType==='DELETE'&&payload.old?.id){
    const removedId=payload.old.id
    setPlans(current=>{
     const remaining=current.filter(p=>p.id!==removedId)
     if(removedId===activePlanIdRef.current&&remaining.length){
      const next=remaining[0];versionRef.current=next.updated_at||null;dirtyRef.current=false;skipSaveRef.current=true
      const loaded=sharedPlanData(next.data)
      baselineRef.current=loaded
      setActivePlanId(next.id);setPlanName(next.name);replaceData(loaded);setActiveId(keepLocalDay(loaded,activeIdRef.current))
     }
     return remaining
    })
   }
  })
  .subscribe(status=>{
   if(status==='SUBSCRIBED'){realtimeConnectedRef.current=true;setCloudStatus('Live – sparas i molnet');setCloudError('')}
   else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
    realtimeConnectedRef.current=false
    setCloudStatus('Live-anslutning misslyckades')
    setCloudError('Realtime: '+status+'. Reservsynk kontrollerar var femte sekund.')
   }
  })
 return ()=>{supabase.removeChannel(channel)}
},[cloudReady])
useEffect(()=>{
 if(!cloudReady||!activePlanId)return
 let stopped=false,inFlight=false
 const checkForUpdates=async()=>{
  if(stopped||inFlight)return
  const id=activePlanIdRef.current
  if(!id)return
  inFlight=true
  try{
   const {data:row,error}=await supabase.from('saved_plans').select('id,name,data,updated_at').eq('id',id).maybeSingle()
   if(error||!row||stopped)return
   if(savingRef.current){const pending=pendingRemoteRef.current;if(!pending||String(row.updated_at)>String(pending.updated_at))pendingRemoteRef.current=row;return}
   if(row.updated_at===versionRef.current)return
   setPlans(current=>current.map(p=>p.id===row.id?{...p,...row}:p))
   if(row.id!==activePlanIdRef.current)return
   const localData=sharedPlanData(dataRef.current)
   const currentName=planNameRef.current.trim()||'Nytt lov'
   const sameAsLocal=row.name===currentName&&JSON.stringify(sharedPlanData(row.data))===JSON.stringify(localData)
   if(sameAsLocal){
    baselineRef.current=sharedPlanData(row.data)
    versionRef.current=row.updated_at||null
    dirtyRef.current=false
    return
   }
   const remoteData=sharedPlanData(row.data)
   if(dirtyRef.current){
    const merged=mergeConcurrent(baselineRef.current||localData,localData,remoteData)
    baselineRef.current=remoteData
    versionRef.current=row.updated_at||null
    setCloudError('')
    setCloudStatus('Synkat – ändringar från annan enhet')
    replaceData(merged,{resetHistory:false})
   }else{
    versionRef.current=row.updated_at||null
    skipSaveRef.current=true
    baselineRef.current=remoteData
    setPlanName(row.name)
    replaceData(remoteData)
    setActiveId(keepLocalDay(remoteData,activeIdRef.current))
    setCloudStatus('Uppdaterat från annan enhet')
   }
  }catch(error){
   if(!stopped){setCloudError(String(error));setCloudStatus('Kunde inte kontrollera synk')}
  }finally{inFlight=false}
 }
 const onWake=()=>{if(document.visibilityState==='visible')checkForUpdates()}
 checkForUpdates()
 const timer=setInterval(checkForUpdates,5000)
 window.addEventListener('focus',onWake)
 document.addEventListener('visibilitychange',onWake)
 return ()=>{stopped=true;clearInterval(timer);window.removeEventListener('focus',onWake);document.removeEventListener('visibilitychange',onWake)}
},[cloudReady,activePlanId])
useEffect(()=>{try{localStorage.setItem('lovplanerare-simple-v1',JSON.stringify({...data,activeDay:activeId}));setStorageError(false)}catch{setStorageError(true)}},[data,activeId])
useEffect(()=>{
 if(!cloudReady||!activePlanId)return
 if(skipSaveRef.current){skipSaveRef.current=false;return}
 dirtyRef.current=true
 setCloudStatus('Sparar...')
 const timer=setTimeout(async()=>{
  const payload={name:planName.trim()||'Nytt lov',data:sharedPlanData(data),updated_at:new Date().toISOString()}
  let query=supabase.from('saved_plans').update(payload).eq('id',activePlanId)
  if(versionRef.current)query=query.eq('updated_at',versionRef.current)
  savingRef.current=true
  const {data:saved,error}=await query.select().maybeSingle()
  savingRef.current=false
  const pending=pendingRemoteRef.current;pendingRemoteRef.current=null
  if(error){setCloudStatus('Kunde inte spara');setCloudError(error.message);return}
  if(!saved){
   if(pending&&pending.id===activePlanId){const remoteData=sharedPlanData(pending.data);const merged=mergeConcurrent(baselineRef.current||payload.data,payload.data,remoteData);baselineRef.current=remoteData;versionRef.current=pending.updated_at||null;dirtyRef.current=true;setCloudError('');setCloudStatus('Löser samtidig ändring…');replaceData(merged,{resetHistory:false});if(pending.name!==payload.name)setPlanName(pending.name);return}
   const {data:latest}=await supabase.from('saved_plans').select('id,name,data,updated_at').eq('id',activePlanId).maybeSingle();
    if(latest){const remoteData=sharedPlanData(latest.data);const merged=mergeConcurrent(baselineRef.current||payload.data,payload.data,remoteData);const retryPayload={name:planNameRef.current.trim()||'Nytt lov',data:merged,updated_at:new Date().toISOString()};savingRef.current=true;const {data:retried,error:retryError}=await supabase.from('saved_plans').update(retryPayload).eq('id',activePlanId).eq('updated_at',latest.updated_at).select().maybeSingle();savingRef.current=false;if(retried){versionRef.current=retried.updated_at||null;baselineRef.current=merged;dirtyRef.current=false;setCloudError('');setCloudStatus('Live – sparat i molnet');setPlans(current=>current.map(p=>p.id===activePlanId?{...p,...retried}:p));skipSaveRef.current=true;replaceData(merged,{resetHistory:false});return}if(retryError)setCloudError(retryError.message)}
    setCloudStatus('Kunde inte synka automatiskt. Dina ändringar finns kvar på den här enheten.');setCloudError('En samtidig ändring kunde inte slås ihop. Försök igen när anslutningen är stabil.');return
  }
  versionRef.current=saved.updated_at||null
  baselineRef.current=payload.data
  setPlans(current=>current.map(p=>p.id===activePlanId?{...p,...saved}:p))
  if(pending&&pending.id===activePlanId&&pending.updated_at!==saved.updated_at){const remoteData=sharedPlanData(pending.data);const merged=mergeConcurrent(payload.data,payload.data,remoteData);baselineRef.current=remoteData;versionRef.current=pending.updated_at||null;dirtyRef.current=true;setCloudStatus('Synkar ändring från annan enhet…');replaceData(merged,{resetHistory:false});if(pending.name!==payload.name)setPlanName(pending.name);return}
  const newerLocalChanges=!sameValue(sharedPlanData(dataRef.current),payload.data)||(planNameRef.current.trim()||'Nytt lov')!==payload.name
  dirtyRef.current=newerLocalChanges
  setCloudStatus(newerLocalChanges?'Sparar senaste ändringen…':'Live – sparat i molnet')
 },650)
 return ()=>clearTimeout(timer)
},[data,planName,activePlanId,cloudReady])
useEffect(()=>{if(day&&day.id!==activeId)setActiveId(day.id)},[day,activeId])
useEffect(()=>{const onEscape=e=>{if(e.key!=='Escape')return;if(confirmDialog){closeConfirm();return}if(pinDialog){setPinDialog(false);return}if((!data.days.length||resizingDays)&&previousPlanRef.current){cancelSetup();return}if(imagePreview){setImagePreview('');return}if(showEditDay){setShowEditDay(false);setEditDayId(null);return}if(selectedId){setActivityDraft(null);setSelectedId(null);setEmojiSearch('');return}if(showCopyMenu){setShowCopyMenu(false);return}if(showAddActivity){setShowAddActivity(false);setNewActivity('');return}};window.addEventListener('keydown',onEscape);return()=>window.removeEventListener('keydown',onEscape)},[confirmDialog,pinDialog,data.days.length,resizingDays,imagePreview,showEditDay,selectedId,showCopyMenu,showAddActivity])
useEffect(()=>{const onKeyDown=e=>{const tag=e.target?.tagName?.toLowerCase();if(e.target?.isContentEditable||['input','textarea','select'].includes(tag))return;if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)redo();else undo()}else if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='y'){e.preventDefault();redo()}};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown)},[])
const openPlan=id=>{const p=plans.find(x=>x.id===id);if(!p)return;previousPlanRef.current=null;versionRef.current=p.updated_at||null;dirtyRef.current=false;skipSaveRef.current=true;setActivePlanId(p.id);activePlanIdRef.current=p.id;setPlanName(p.name);const loaded=sharedPlanData(p.data);baselineRef.current=loaded;restoreHistory(p.id);replaceData(loaded,{resetHistory:false});setActiveId(loaded.days[0]?.id||null);setSelectedId(null)}
const createPlan=()=>{if(!cloudReady||!activePlanId||newPlanDraftRef.current)return;previousPlanRef.current={activePlanId,planName,data:sharedPlanData(data),activeId};newPlanDraftRef.current=true;const blank=normalizeStoredData(null,starter);blank.holidayTitle='';dirtyRef.current=false;skipSaveRef.current=true;setActivePlanId(null);setPlanName('Nytt lov');replaceData(blank);setActiveId(null);setSelectedId(null);setCloudError('');setCloudStatus('Fyll i lovets namn och datum – inget sparas förrän du skapar dagarna')}
const askConfirm=(message,onConfirm,title='Bekräfta')=>setConfirmDialog({message,onConfirm,title});
 const closeConfirm=()=>setConfirmDialog(null);
 const cancelSetup=()=>{const previous=previousPlanRef.current;if(!previous)return;setResizingDays(false);newPlanDraftRef.current=false;setActivePlanId(previous.activePlanId);setPlanName(previous.planName);const loaded=previous.data;baselineRef.current=loaded;versionRef.current=plans.find(p=>p.id===previous.activePlanId)?.updated_at||versionRef.current;dirtyRef.current=false;skipSaveRef.current=true;replaceData(loaded);setActiveId(previous.activeId||loaded.days[0]?.id||null);setSelectedId(null);previousPlanRef.current=null;setCloudError('');setCloudStatus('Tillbaka till föregående lov')};
 const planDateRange=value=>{const dates=(value?.days||[]).map(d=>d.date).filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date||'')).sort();const format=date=>{const [year,month,day]=date.split('-');return day+'/'+month+'/'+year};return dates.length?dates.length===1?format(dates[0]):format(dates[0])+'–'+format(dates[dates.length-1]):'datum saknas'};
 const deletePlan=()=>{if(!activePlanId||plans.length<2)return;deleteTargetRef.current={id:activePlanId,name:planName.trim()||'Namnlöst lov',dateRange:planDateRange(data)};setCloudError('');setPinError('');setPinValue('');setPinDialog(true)};
 const submitDeletePlan=()=>{const pin=pinValue.trim(),target=deleteTargetRef.current;if(!/^[0-9]{6,8}$/.test(pin)){setPinError('PIN-koden ska bestå av 6–8 siffror.');return}if(!target)return;setPinError('');setPinDialog(false);askConfirm('Vill du ta bort \"'+target.name+'\" ('+target.dateRange+')? Alla dagar och aktiviteter i lovet raderas permanent.',async()=>{setCloudStatus('Kontrollerar PIN...');const {data:deleted,error}=await supabase.rpc('delete_saved_plan_with_pin',{p_plan_id:target.id,p_pin:pin});if(error){setPinError(error.message);setCloudStatus('Kunde inte ta bort lovet');setPinDialog(true);return}if(!deleted){setPinError('Fel PIN-kod. Lovet är inte borttaget.');setCloudStatus('Fel PIN-kod');setPinDialog(true);return}const {data:remainingRows,error:refreshError}=await supabase.from('saved_plans').select('*').order('updated_at',{ascending:false});if(refreshError){setCloudError(refreshError.message);setCloudStatus('Lovet togs bort, men listan kunde inte uppdateras');return}let remaining=remainingRows||[];if(!remaining.length){const fallback=normalizeStoredData(null,starter);const {data:created,error:createError}=await supabase.from('saved_plans').insert({name:'Mitt lov',data:fallback}).select().single();if(createError){setPlans([]);setActivePlanId(null);setCloudError(createError.message);setCloudStatus('Lovet togs bort, men kunde inte skapa ett nytt');replaceData(fallback);setActiveId(null);return}remaining=[created]}const p=remaining[0];deleteTargetRef.current=null;setPinValue('');setPlans(remaining);versionRef.current=p.updated_at||null;dirtyRef.current=false;skipSaveRef.current=true;setActivePlanId(p.id);setPlanName(p.name);const loaded=sharedPlanData(p.data);baselineRef.current=loaded;replaceData(loaded);setActiveId(loaded.days[0]?.id||null);setSelectedId(null);setCloudStatus('Lovet är borttaget')},'Ta bort \"'+target.name+'\"')};
const patchDay=fn=>setData(d=>({...d,days:d.days.map(x=>x.id===day?.id?fn(x):x)}))
const removeStaff=name=>patchDay(d=>({...d,staff:(d.staff||[]).filter(person=>person!==name),activities:(d.activities||[]).map(a=>{const assigned=assignedStaff(a.staff);return assigned.includes(name)?{...a,staff:assigned.filter(person=>person!==name)}:a})}))
const clearDay=()=>{if(!day)return;askConfirm('Rensa innehållet på '+dayDisplayName(day,data.days.indexOf(day))+'? Aktiviteter, barnantal och manuell röd dag-markering tas bort. Lovets personal behålls. Datum och eget namn behålls. Automatiska helgdagar ligger kvar.',()=>{patchDay(d=>({...d,children:0,activities:[],redDay:false}));setSelectedId(null)},'Rensa dagen')}
const placed=useMemo(()=>placement(day?.activities||[]),[day?.activities])
const dayWarnings=useMemo(()=>{const activities=[...(day?.activities||[])].sort((a,b)=>a.start-b.start);const warnings=[];let furthestEnd=-Infinity,furthestActivity=null;for(const activity of activities){if(activity.title?.trim()&&!assignedStaff(activity.staff).length)warnings.push({id:'staff-'+activity.id,type:'staff',activityId:activity.id,message:'Ingen ansvarig personal: '+activity.title});if(furthestActivity){if(activity.start<furthestEnd)warnings.push({id:'overlap-'+activity.id,type:'overlap',activityId:activity.id,message:'Överlappning: '+activity.title+' börjar innan '+furthestActivity.title+' är slut'});else if(activity.start-furthestEnd>=15)warnings.push({id:'gap-'+activity.id,type:'gap',activityId:activity.id,message:'Lucka på '+(activity.start-furthestEnd)+' min före '+activity.title})}if(activity.start+activity.duration>furthestEnd){furthestEnd=activity.start+activity.duration;furthestActivity=activity}}return warnings},[day?.activities])
const createDaysNow=async()=>{
 if(creatingPlanRef.current)return
 const name=planNameRef.current.trim()
 if(newPlanDraftRef.current&&!name){setCloudError('Ange ett namn på lovet innan du skapar det.');return}
 const resizingExisting=!!previousPlanRef.current&&!newPlanDraftRef.current
 const preferredDayId=resizingExisting?previousPlanRef.current.activeId:activeId
 const previousDays=resizingExisting?(previousPlanRef.current.data.days||[]):[]
 const days=resizePlanDays(previousDays,dayCount,startDate,()=>freshDay())
 const nextData={...dataRef.current,days}
 if(newPlanDraftRef.current){
  creatingPlanRef.current=true
  setCreatingPlan(true)
  setCloudStatus('Skapar nytt lov...')
  setCloudError('')
  try{
   const {data:created,error}=await supabase.from('saved_plans').insert({name,data:sharedPlanData(nextData)}).select().single()
   if(error){setCloudError(error.message);setCloudStatus('Kunde inte skapa lovet – inget befintligt lov har ändrats. Försök igen.');return}
   if(!created?.id){setCloudError('Databasen bekräftade inte att ett nytt lov skapades.');setCloudStatus('Kunde inte bekräfta det nya lovet');return}
   newPlanDraftRef.current=false
   const {data:latestRows,error:refreshError}=await supabase.from('saved_plans').select('*').order('updated_at',{ascending:false})
   const confirmedRows=!refreshError&&Array.isArray(latestRows)?latestRows:null
   setPlans(confirmedRows?confirmedRows:[created,...plans.filter(p=>p.id!==created.id)])
   baselineRef.current=sharedPlanData(created.data)
   versionRef.current=created.updated_at||null
   dirtyRef.current=false
   skipSaveRef.current=true
   setActivePlanId(created.id)
   setPlanName(created.name)
   replaceData(sharedPlanData(created.data))
   setActiveId(created.data?.days?.[0]?.id||days[0].id)
   setSelectedId(null)
   previousPlanRef.current=null
   setCloudStatus('Nytt lov skapat och valt – sparat i molnet')
   if(refreshError)setCloudError('Lovet skapades och valdes, men listan kunde inte uppdateras från servern.')
  }catch(error){
   setCloudError(String(error))
   setCloudStatus('Kunde inte skapa lovet – befintliga lov är orörda')
  }finally{
   creatingPlanRef.current=false
   setCreatingPlan(false)
  }
 }else{
  setData(d=>({...d,days}))
  setActiveId(days.some(d=>d.id===preferredDayId)?preferredDayId:days[0]?.id||null)
  setSelectedId(null)
  previousPlanRef.current=null
  setResizingDays(false)
 }
};
const createDays=()=>{
 if(!Number.isInteger(dayCount)||dayCount<1||dayCount>20){setCloudError('Välj mellan 1 och 20 dagar.');return}
 if(newPlanDraftRef.current&&!startDate.trim()){
  setCloudError('Välj ett startdatum innan du skapar lovet.')
  return
 }
 if(newPlanDraftRef.current&&!isValidISODate(startDate)){
  setCloudError('Startdatumet är ogiltigt. Välj ett giltigt datum.')
  return
 }
 const proceed=()=>{
  const previousCount=previousPlanRef.current&&!newPlanDraftRef.current?(previousPlanRef.current.data.days||[]).length:dayCount
  if(dayCount<previousCount){
   askConfirm('Du minskar antalet dagar. De sista '+(previousCount-dayCount)+' dagarna och deras innehåll tas bort. Vill du fortsätta?',createDaysNow,'Minska antal dagar')
   return
  }
  createDaysNow()
 }
 if(!startDate){
  proceed()
  return
 }
 if(!isValidISODate(startDate)){setCloudError('Startdatumet är ogiltigt.');return}
 const first=new Date(startDate+'T12:00:00')
 const calendar=getSwedishCalendarInfo(startDate)
 const weekend=[0,6].includes(first.getDay())
 if(weekend||calendar.isRedDay||calendar.note){
  const details=[weekend?'Startdatumet ligger på en helg.':'',calendar.isRedDay?'Startdatumet är en röd dag ('+calendar.holidayName+').':'',calendar.note?'Datumet är '+calendar.note+'.':''].filter(Boolean).join(' ')
  askConfirm(details+' Datumet används som första planeringsdag. Vill du fortsätta?',proceed,'Kontrollera startdatum')
  return
 }
 proceed()
}
const addDay=()=>{if(data.days.length>=20)return;const previous=data.days[data.days.length-1];const next={...freshDay(),date:previous?.date?addWeekdays(previous.date,1):'',staff:[]};setData(d=>({...d,days:[...d.days,next]}));setActiveId(next.id);setSelectedId(null);setEditDayId(next.id);setEditDayLabel('');setEditDayDate(next.date);setDayDateError('');setShowEditDay(true)}
const deleteDay=(dayId)=>{const index=data.days.findIndex(d=>d.id===dayId);if(index<0||data.days.length<=1)return;const target=data.days[index];askConfirm('Ta bort '+dayDisplayName(target,index)+' och allt innehåll på den dagen? Övriga dagar och deras planering behålls.',()=>{const remaining=data.days.filter(d=>d.id!==dayId);setData(d=>({...d,days:d.days.filter(x=>x.id!==dayId)}));if(activeId===dayId){const next=remaining[Math.min(index,remaining.length-1)];setActiveId(next?.id||null);setSelectedId(null)}if(editDayId===dayId){setShowEditDay(false);setEditDayId(null)}if(copyTargetId===dayId)setCopyTargetId('');setShowCopyMenu(false)},'Ta bort dag')}
const copyDayContent=(source,target)=>({...target,children:source.children,staff:[...(source.staff||[])],redDay:!!source.redDay,activities:(source.activities||[]).map(activity=>({...activity,id:uid()}))})
const copyToDay=targetId=>{const target=data.days.find(d=>d.id===targetId);if(!day||!target)return;askConfirm('Ersätt innehållet på '+dayDisplayName(target,data.days.indexOf(target))+' med en kopia av '+dayDisplayName(day,data.days.indexOf(day))+'?',()=>{setData(d=>({...d,days:d.days.map(x=>x.id===targetId?copyDayContent(day,x):x)}));setActiveId(targetId);setSelectedId(null);setShowCopyMenu(false)},'Kopiera till vald dag')}
const copyAsNewDay=()=>{if(!day||data.days.length>=20)return;const previous=data.days[data.days.length-1];const next=copyDayContent(day,freshDay(data.days.length));if(previous?.date)next.date=addWeekdays(previous.date,1);setData(d=>({...d,days:[...d.days,next]}));setActiveId(next.id);setSelectedId(null);setShowCopyMenu(false)}

const getMinute=e=>{const r=e.currentTarget.getBoundingClientRect();return snap(START+((e.clientY-r.top)/HOUR_HEIGHT)*60)}
const addActivity=(item,start)=>{const currentDay=dataRef.current.days.find(x=>x.id===activeIdRef.current);if(!currentDay||!item)return;const duration=item.duration||60;const activities=currentDay.activities||[];let candidate=fitActivityTime(start,duration);const overlaps=(slot)=>activities.some(a=>slot.start<a.start+a.duration&&slot.start+slot.duration>a.start);if(overlaps(candidate)){const ordered=[...activities].sort((a,b)=>a.start-b.start);let cursor=START;for(const existing of ordered){if(existing.start-cursor>=duration){candidate=fitActivityTime(cursor,duration);break}cursor=Math.max(cursor,existing.start+existing.duration)}if(overlaps(candidate))candidate=fitActivityTime(Math.max(cursor,START),duration)}const a={id:uid(),libraryId:item.id,title:item.title,emoji:item.emoji||'⭐',color:item.color||'green',...candidate,staff:[]};setData(d=>({...d,days:d.days.map(x=>x.id===activeIdRef.current?{...x,activities:[...(x.activities||[]),a]}:x)}))}
const onDrop=e=>{e.preventDefault();const minute=getMinute(e),raw=e.dataTransfer.getData('text/plain');if(!raw)return;try{const p=JSON.parse(raw);if(p.type==='library'){const item=data.library.find(x=>x.id===p.id);if(item)addActivity(item,minute)}else if(p.type==='move')patchDay(d=>({...d,activities:d.activities.map(x=>x.id===p.id?{...x,...fitActivityTime(minute,x.duration)}:x)}))}catch{}setHoverMinute(null);setDragging(false)}
const updateSelected=patch=>{if(!selectedId)return;if(Object.prototype.hasOwnProperty.call(patch,'title'))setActivityNameError('');setActivityDraft(current=>{const base=current||selected;if(!base)return current;const updated={...base,...patch};return {...updated,...fitActivityTime(updated.start,updated.duration)}})}
const commitSelectedActivity=()=>{if(!activityDraft)return;const title=String(activityDraft.title||'').trim();if(!title){setActivityNameError('Aktivitetens namn måste fyllas i.');return}const draft={...activityDraft,title};setData(current=>({...current,days:current.days.map(x=>({...x,activities:(x.activities||[]).map(a=>String(a.id)===String(draft.id)?draft:a)}))}));setActivityDraft(null);setSelectedId(null);setEmojiSearch('');setActivityNameError('')}
const deleteSelectedActivity=(activityId=selectedId)=>{if(!activityId)return;askConfirm('Ta bort aktiviteten från schemat?',()=>{dirtyRef.current=true;setData(current=>({...current,days:current.days.map(x=>({...x,activities:(x.activities||[]).filter(a=>String(a.id)!==String(activityId))}))}));setActivityDraft(null);setSelectedId(null);setEmojiSearch('');setCloudStatus('Aktiviteten tas bort…')},'Ta bort aktivitet')}
const addStaff=()=>{const name=newStaff.trim();if(!name||!day)return;const key=name.toLocaleLowerCase('sv-SE');patchDay(d=>{const exists=(d.staff||[]).some(existing=>existing.toLocaleLowerCase('sv-SE')===key);return exists?d:{...d,staff:[...(d.staff||[]),name]}});setNewStaff('')}
const addOwnActivity=()=>{const title=newActivity.trim();if(!title)return;setData(d=>({...d,library:[...d.library,{id:uid(),title,emoji:newActivityEmoji||'⭐',color:'purple',duration:60}]}));setNewActivity('');setSuggestedEmoji('');setNewActivityEmoji('');setShowAddActivity(false)}
const removeLibraryActivity=(item)=>{if(!item?.id)return;dirtyRef.current=true;setData(current=>({...current,library:(current.library||[]).filter(x=>String(x.id)!==String(item.id))}));setCloudStatus('Aktiviteten tas bort från listan…')}
const saveEditedDay=()=>{if(!editDayId)return;const duplicate=data.days.find(x=>x.id!==editDayId&&editDayDate&&x.date===editDayDate);if(duplicate){setDayDateError('Det finns redan en planeringsdag med det datumet. Välj ett annat datum.');return}setDayDateError('');setData(d=>({...d,days:d.days.map(x=>x.id===editDayId?{...x,date:editDayDate,label:editDayLabel.trim()}:x).sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date):a.date?-1:b.date?1:0)}));setShowEditDay(false);setEditDayId(null)}
const previewHoliday=()=>{
 const days=data.days||[];if(!days.length)return;setPreviewZoom(100);setDownloadMessage('');
 const timeW=105,dayW=360,row=94,gridHeight=11*row,weekHeight=1218,pageHeight=1368;
 const groups=[],groupByKey=new Map();
 days.forEach((d,index)=>{
  let key,slot;
  if(/^\d{4}-\d{2}-\d{2}$/.test(d.date||'')){
   const date=new Date(d.date+'T12:00:00Z');
   const weekday=date.getUTCDay();
   const monday=new Date(date);
   monday.setUTCDate(date.getUTCDate()-((weekday+6)%7));
   key=monday.toISOString().slice(0,10);
   slot=weekday===0?6:weekday-1;
  }else{
   key='utan-datum-'+Math.floor(index/5);
   slot=index%5;
  }
  let group=groupByKey.get(key);
  if(!group){
   group={key,firstIndex:index,slots:Array(5).fill(null)};
   groupByKey.set(key,group);groups.push(group);
  }
  if(slot>4||group.slots[slot])slot=group.slots.findIndex(value=>!value);
  if(slot>=0)group.slots[slot]={day:d,index};
 });
 groups.sort((a,b)=>a.firstIndex-b.firstIndex);
 const width=timeW+5*dayW+30,height=groups.length*pageHeight;
 const scale=Math.min(1754/width,12000/height);
 const canvas=document.createElement('canvas');
 canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(scale,scale);
 const colors={peach:'#fff0e4',green:'#e8f5e9',blue:'#e9f2ff',yellow:'#fff7d9',purple:'#f1ebff',pink:'#ffedf3'};
 const borders={peach:'#e89b63',green:'#69a978',blue:'#7199d4',yellow:'#d8b94f',purple:'#9c80d2',pink:'#d78ca7'};
 ctx.fillStyle='#f5f8f5';ctx.fillRect(0,0,width,height);
 const holidayName=planName.trim()||'Lovplanering';
  const wrapActivityTitle=(value,maxWidth,fontSize)=>{ctx.font='900 '+fontSize+'px Nunito,Arial';const words=String(value||'').trim().split(/\s+/).filter(Boolean);const lines=[];let line='';for(const word of words){let piece='';for(const char of word){const candidate=piece+char;if(ctx.measureText(candidate).width>maxWidth&&piece){if(line){lines.push(line);line=''}lines.push(piece);piece=char}else piece=candidate}const candidate=line?line+' '+piece:piece;if(ctx.measureText(candidate).width<=maxWidth)line=candidate;else{if(line)lines.push(line);line=piece}}if(line)lines.push(line);return lines.length?lines:[''];};
 const drawWrappedText=(value,x,y,maxWidth,lineHeight,maxLines=2)=>{const words=String(value||'').split(/\s+/).filter(Boolean);const lines=[];let line='';for(const word of words){const candidate=line?line+' '+word:word;if(ctx.measureText(candidate).width<=maxWidth){line=candidate;continue}if(line)lines.push(line);line=word;if(lines.length>=maxLines)break}if(line&&lines.length<maxLines)lines.push(line);if(lines.length===maxLines&&words.join(' ').length>lines.join(' ').length){let last=lines[lines.length-1];while(last&&ctx.measureText(last+'…').width>maxWidth)last=last.slice(0,-1);lines[lines.length-1]=last+'…'}lines.forEach((text,index)=>ctx.fillText(text,x,y+index*lineHeight,maxWidth))};
 groups.forEach((group,weekIndex)=>{
  const pageTop=weekIndex*pageHeight;
  ctx.fillStyle='#263c2e';ctx.font='900 38px Nunito,Arial';ctx.fillText(holidayName,35,pageTop+48,Math.max(100,width-70));
  ctx.fillStyle='#647568';ctx.font='700 18px Nunito,Arial';ctx.fillText(days.length+' '+(days.length===1?'dag':'dagar')+' · VECKA '+(weekIndex+1)+' AV '+groups.length,37,pageTop+80);
  const weekTop=pageTop+105;
  const gridTop=weekTop+145;
  const weekDate=group.key.startsWith('utan-datum-')?null:new Date(group.key+'T12:00:00Z');
  const weekNumber=weekDate?dayWeekNumber(group.key):null;
  const weekLabel=weekNumber?'VECKA '+weekNumber+' · '+weekDate.getUTCFullYear():'VECKA '+(weekIndex+1);
  ctx.fillStyle='#e8f0e9';ctx.beginPath();ctx.roundRect(15,weekTop,width-30,weekHeight-12,13);ctx.fill();
  ctx.fillStyle='#315b3b';ctx.font='900 19px Nunito,Arial';ctx.fillText(weekLabel,28,weekTop+25);
  group.slots.forEach((entry,slot)=>{
   const x=timeW+slot*dayW;
   ctx.fillStyle=entry?(entry.day.redDay||getSwedishCalendarInfo(entry.day.date).isRedDay?'#fff0f0':'#fff'):'#f8faf8';
   ctx.fillRect(x,weekTop+36,dayW-5,100);
   if(entry){
    const d=entry.day,index=entry.index;
    const red=d.redDay||getSwedishCalendarInfo(d.date).isRedDay;
    if(red){ctx.fillStyle='rgba(220,55,55,.10)';ctx.fillRect(x,weekTop+36,dayW-5,100);}
    ctx.fillStyle='#263c2e';ctx.font='900 18px Nunito,Arial';drawWrappedText(dayDisplayName(d,index),x+12,weekTop+59,dayW-25,18,2);
    ctx.fillStyle='#647568';ctx.font='800 12px Nunito,Arial';ctx.fillText((d.date?dayDateLabel(d.date):'')+' · v. '+(dayWeekNumber(d.date)??'–'),x+12,weekTop+96,dayW-25);
    ctx.font='700 12px Nunito,Arial';ctx.fillText('Barn: '+(Number(d.children)||0),x+12,weekTop+112,dayW-25);
    ctx.fillText('Personal: '+((d.staff||[]).join(', ')||'Ej angiven'),x+12,weekTop+128,dayW-25);
    if(red){const holiday=getSwedishCalendarInfo(d.date).holidayName||'RÖD DAG';ctx.fillStyle='#a52e2e';ctx.font='900 11px Nunito,Arial';ctx.fillText(holiday.toLocaleUpperCase('sv-SE'),x+12,weekTop+132,dayW-25);}
   }else{
    ctx.fillStyle='#a0aca2';ctx.font='800 14px Nunito,Arial';ctx.fillText(['MÅNDAG','TISDAG','ONSDAG','TORSDAG','FREDAG'][slot],x+12,weekTop+66);
    ctx.font='12px Nunito,Arial';ctx.fillText('Ingen planerad dag',x+12,weekTop+88);
   }
  });
  ctx.fillStyle='#fff';ctx.fillRect(timeW,gridTop,5*dayW,gridHeight);
  group.slots.forEach((entry,slot)=>{
   const x=timeW+slot*dayW;
   if(entry&&(entry.day.redDay||getSwedishCalendarInfo(entry.day.date).isRedDay)){
    ctx.fillStyle='rgba(220,55,55,.10)';ctx.fillRect(x,gridTop,dayW,gridHeight);
   }
  });
  for(let i=0;i<=11;i++){
   const y=gridTop+i*row;ctx.strokeStyle='#dfe8e0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(timeW,y);ctx.lineTo(timeW+5*dayW,y);ctx.stroke();
   if(i<11){ctx.fillStyle='#738278';ctx.font='700 14px Nunito,Arial';ctx.fillText(clock(START+i*60),22,y+5);}
  }
  for(let i=0;i<=5;i++){
   const x=timeW+i*dayW;ctx.strokeStyle='#dfe8e0';ctx.beginPath();ctx.moveTo(x,weekTop+36);ctx.lineTo(x,gridTop+gridHeight);ctx.stroke();
  }
  group.slots.forEach((entry,slot)=>{
   if(!entry)return;
   const dayX=timeW+slot*dayW;
   placement(entry.day.activities||[]).forEach(a=>{
    const columnCount=Math.max(1,a.total||1),columnIndex=Math.max(0,Math.min(columnCount-1,a.col||0)),columnWidth=dayW/columnCount;
    const x=dayX+columnIndex*columnWidth+5,y=gridTop+((a.start-START)/60)*row+3,bw=columnWidth-10,bh=Math.max(32,(a.duration/60)*row-6);
    ctx.fillStyle=colors[a.color]||'#e8f5e9';ctx.strokeStyle=borders[a.color]||'#69a978';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(x,y,bw,bh,9);ctx.fill();ctx.stroke();
     const showEmoji=bw>=105,titleX=x+(showEmoji?31:8),titleWidth=Math.max(12,bw-(showEmoji?39:16));
     const isCompact=bh<44,titleY=y+(isCompact?14:18);
     if(showEmoji){ctx.font='16px \"Apple Color Emoji\",\"Segoe UI Emoji\",sans-serif';ctx.textBaseline='alphabetic';ctx.fillText(a.emoji||'⭐',x+8,titleY);}
     ctx.fillStyle='#263c2e';ctx.textBaseline='alphabetic';
     const timingLabel=isCompact?a.duration+' min':clock(a.start)+'–'+clock(a.start+a.duration)+' · '+a.duration+' min';
     let titleLines=[],titleFont=13,lineHeight=14;
     for(;titleFont>=8;titleFont--){lineHeight=titleFont+2;titleLines=wrapActivityTitle(a.title,titleWidth,titleFont);const available=Math.max(1,Math.floor((bh-(isCompact?29:31))/lineHeight));if(titleLines.length<=available)break;}
     if(titleLines.length>Math.max(1,Math.floor((bh-(isCompact?29:31))/lineHeight))){titleFont=8;lineHeight=10;titleLines=wrapActivityTitle(a.title,titleWidth,titleFont);}
     ctx.font='900 '+titleFont+'px Nunito,Arial';titleLines.forEach((line,index)=>ctx.fillText(line,titleX,titleY+index*lineHeight,titleWidth));
     ctx.fillStyle='#52665a';ctx.font=isCompact?'800 8px Nunito,Arial':'700 10px Nunito,Arial';
     const timingY=Math.min(y+bh-3,titleY+titleLines.length*lineHeight+5);
     ctx.fillText(timingLabel,x+8,timingY,Math.max(25,bw-16));
    const assigned=assignedStaff(a.staff);
    if(assigned.length&&bh>=42){
     ctx.fillStyle='#405f49';ctx.font='800 '+Math.max(8,Math.min(11,bw/24))+'px Nunito,Arial';
     ctx.fillText('Ansvarig: '+assigned.join(', '),x+8,y+Math.min(bh-5,Math.max(30,bh-7)),Math.max(25,bw-16));
    }
   });
  });
 });
 setImageFilename(holidayName.toLowerCase().replace(/[^a-z0-9åäö-]+/g,'-').replace(/^-|-$/g,'')+'.png');
 setImagePreview(canvas.toDataURL('image/png'));
}
 const blockWhileLoading=e=>{if(!cloudReady){e.preventDefault();e.stopPropagation()}};
if(!data.days.length||resizingDays)return <div className="app setupPage" aria-busy={!cloudReady} aria-disabled={!cloudReady} inert={!cloudReady} onClickCapture={blockWhileLoading} onChangeCapture={blockWhileLoading} onPointerDownCapture={blockWhileLoading} onKeyDownCapture={blockWhileLoading} onClick={e=>{if(e.target===e.currentTarget)cancelSetup()}}><div className="setupCard" onClick={e=>e.stopPropagation()}><div className="logoMark">📋</div><p className="kicker">LOVPLANERAREN</p><h1>Nu planerar vi lovet!</h1><p className="lead">När börjar lovplaneringen och hur många dagar ska ni planera?</p><label className="setupDateField"><span>Lovets namn</span><input type="text" maxLength={80} value={planName} onChange={e=>{setPlanName(e.target.value);setCloudError('')}} placeholder="T.ex. Jullov 2026" autoFocus/></label><label className="setupDateField"><span>Första dagen</span><input type="date" value={startDate} onChange={e=>{setStartDate(e.target.value);setCloudError('')}}/></label><div className="numberPicker"><button aria-label="Minska antal dagar" onClick={()=>setDayCount(n=>Math.max(1,n-1))}><Minus/></button><strong>{dayCount}</strong><button aria-label="Öka antal dagar" onClick={()=>setDayCount(n=>Math.min(20,n+1))}><Plus/></button></div><p className="helper">📅 Vardagar skapas automatiskt. Veckonummer och svenska röda dagar räknas ut från kalendern.</p><button className="bigPrimary" onClick={createDays} disabled={creatingPlan}>{creatingPlan?'Skapar lovet…':<>Skapa {dayCount} {dayCount===1?'dag':'dagar'} <ChevronRight/></>}</button>{cloudError&&<p className="fieldError" role="alert">{cloudError}</p>}{previousPlanRef.current&&<button type="button" className="setupCancelButton" onClick={cancelSetup}>Avbryt och gå tillbaka</button>}</div>{confirmDialog&&<div className="activityModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)closeConfirm()}}><section className="activityModal confirmModal" role="dialog" aria-modal="true" aria-label={confirmDialog.title}><div className="editHeading"><h2>{confirmDialog.title}</h2><button aria-label="Stäng" onClick={closeConfirm}><X/></button></div><p>{confirmDialog.message}</p><div className="activityModalActions"><button className="deleteActivity" onClick={closeConfirm}>Avbryt</button><button className="doneActivity" onClick={()=>{const action=confirmDialog.onConfirm;closeConfirm();action?.()}}>Bekräfta</button></div></section></div>}</div>
return <div className="app" aria-busy={!cloudReady} aria-disabled={!cloudReady} inert={!cloudReady} onClickCapture={blockWhileLoading} onChangeCapture={blockWhileLoading} onPointerDownCapture={blockWhileLoading} onKeyDownCapture={blockWhileLoading}>
<header className="topbar"><div className="brand"><span>📋</span><b>Lovplaneraren</b></div><div className="topRight"><span className="cloudSaveStatus" title={cloudError||'Status: '+cloudStatus} aria-live="polite">{cloudStatus}</span>{cloudError&&<span className="cloudErrorText" title={cloudError}>⚠ {cloudError}</span>}<select className="savedPlanSelect" aria-label="Välj sparat lov" value={activePlanId||''} onChange={e=>openPlan(e.target.value)}>{plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input className="planNameInput" aria-label="Namn på sparat lov" value={planName} onChange={e=>setPlanName(e.target.value)} placeholder="Namn på lovet"/><button className="newPlanButton" onClick={createPlan} disabled={!cloudReady||!activePlanId}><Plus size={16}/> Nytt lov</button><button className="printButton" onClick={previewHoliday}><ImageDown size={18}/> Förhandsvisa lovet</button></div></header>
<div className="dayTabs">
 <div className="dayTabsTop">
  <div className="dayTabsLabel"><CalendarDays size={19}/><b>Välj dag</b><span>{data.days.length} {data.days.length===1?'dag':'dagar'}</span></div>
  <div className="dayTabList">{data.days.map((d,i)=><div className="dayTabItem" key={d.id}>
   <button className={d.id===day.id?'dayTab active':'dayTab'} onClick={()=>{setActiveId(d.id);setSelectedId(null)}}><span>{d.label?.trim()||dayDateLabel(d.date)||'Välj datum'}</span><small>{d.date?(d.label?.trim()?dayDateLabel(d.date)+' · ':'')+'v. '+dayWeekNumber(d.date)+' · ':''}{getSwedishCalendarInfo(d.date).isRedDay?'🔴 '+getSwedishCalendarInfo(d.date).holidayName+' · ':d.redDay?'🔴 Röd dag · ':''}{getSwedishCalendarInfo(d.date).note?getSwedishCalendarInfo(d.date).note+' · ':''}{d.activities.length?d.activities.length+' '+(d.activities.length===1?'aktivitet':'aktiviteter'):'Planera dag'}</small></button>
   <button type="button" className="editDayTabButton" aria-label={'Ändra '+dayDisplayName(d,i)} title="Ändra dag eller datum" onClick={()=>{setActiveId(d.id);setEditDayId(d.id);setEditDayLabel(d.label||'');setEditDayDate(d.date||'');setShowEditDay(true)}}><Pencil size={14}/></button>
   <button type="button" className="deleteDayTabButton" aria-label={'Ta bort '+dayDisplayName(d,i)} title={data.days.length<=1?"Minst en dag måste finnas kvar":"Ta bort dagen"} disabled={data.days.length<=1} onClick={()=>deleteDay(d.id)}><Trash2 size={14}/></button>
  </div>)}</div>
 </div>
 <div className="dayTabsActions">
  <button className="addDayButton" onClick={addDay} disabled={data.days.length>=20}><Plus size={17}/> Lägg till dag</button>
  <div className="copyDayControl"><button className="copyDayButton" onClick={()=>{setShowCopyMenu(v=>!v);setCopyTargetId(data.days.find(d=>d.id!==day.id)?.id||'')}}>Kopiera dag</button>{showCopyMenu&&<div className="copyDayMenu"><b>Kopiera upplägget från den här dagen</b><label>Till en befintlig dag<select value={copyTargetId} onChange={e=>setCopyTargetId(e.target.value)}><option value="">Välj dag...</option>{data.days.filter(d=>d.id!==day.id).map(d=><option key={d.id} value={d.id}>{dayDisplayName(d,data.days.indexOf(d))}</option>)}</select></label><button onClick={()=>copyTargetId&&copyToDay(copyTargetId)} disabled={!copyTargetId}>Kopiera till vald dag</button><button className="copyNewDay" onClick={copyAsNewDay} disabled={data.days.length>=20}>Kopiera som ny dag</button></div>}</div>
  <button className="resetDays clearDayButton" onClick={clearDay}><Trash2 size={14}/> Rensa dagen</button>
  <button className="resetDays" onClick={deletePlan} disabled={plans.length<2}>Ta bort lov</button>
  <button className="resetDays" onClick={()=>{previousPlanRef.current={activePlanId,planName,data:sharedPlanData(data),activeId};setResizingDays(true);setDayCount(data.days.length);setStartDate(data.days[0]?.date||'');setCloudError('')}}>Ändra antal dagar</button>
 </div>
</div>
<main className="workspace"><section className="mainColumn"><div className="timelineCard"><div className="timelineHeader"><div><Clock3 size={20}/><b>Dagens tider</b>{dayIsRed&&<span className="redDayBadge">🔴 {dayCalendar.holidayName||'RÖD DAG'}</span>}{dayCalendar.note&&<span className="calendarNoteBadge">{dayCalendar.note}</span>}</div><div className="timelineHeaderActions"><button className={dayIsRed?"redDayToggle active":"redDayToggle"} disabled={dayCalendar.isRedDay} onClick={()=>patchDay(d=>({...d,redDay:!d.redDay}))}>{dayCalendar.isRedDay?'🔒 Automatisk helgdag':day.redDay?"✓ Röd dag markerad":"＋ Markera röd dag"}</button><span>07:00–18:00</span></div></div><div className="scheduleTools"><div className="undoControls"><button type="button" onClick={undo} disabled={!historyRef.current.past.length} title="Ångra (Ctrl+Z)"><Undo2 size={15}/> Ångra</button><button type="button" onClick={redo} disabled={!historyRef.current.future.length} title="Gör om (Ctrl+Y)"><Redo2 size={15}/> Gör om</button></div><div className={dayWarnings.length?'scheduleWarnings hasWarnings':'scheduleWarnings'}>{dayWarnings.length?<><div className="scheduleWarningsHeading"><AlertTriangle size={16}/><b>{dayWarnings.length} {dayWarnings.length===1?'sak':'saker'} att kontrollera</b></div><div className="scheduleWarningList">{dayWarnings.map(w=><button type="button" key={w.id} onClick={()=>openActivityEditor(w.activityId)}><span>{w.type==='staff'?'Personal':w.type==='overlap'?'Överlappning':'Tidslucka'}</span>{w.message}</button>)}</div></>:<span className="scheduleAllClear"><Check size={15}/> Inga schemavarningar på den här dagen</span>}</div></div><section className="settingsStrip">
<div className="dayInfoBar"><section className="dayInfoCard"><div className="dayInfoTitle"><span className="dayInfoIcon childrenIcon">🧒</span><div><h2>Hur många barn?</h2><p>Antal anmälda idag</p></div></div><div className="childrenInput"><input aria-label="Antal anmälda barn" aria-invalid={!!childrenError} aria-describedby={childrenError?"children-count-error":undefined} type="number" min="0" max="99" step="1" required inputMode="numeric" value={day.children??""} onChange={e=>{const value=e.target.value;if(value===""){setChildrenError("");patchDay(d=>({...d,children:""}));return}const numeric=Number(value);if(Number.isInteger(numeric)&&numeric>=0&&numeric<=99){setChildrenError("");patchDay(d=>({...d,children:numeric}))}else{setChildrenError("Ange ett heltal mellan 0 och 99.");e.target.value=String(day.children??0)}}} onBlur={e=>{if(e.target.value===""){patchDay(d=>({...d,children:0}));setChildrenError("")}}}/><span>barn</span></div>{childrenError&&<small id="children-count-error" className="fieldError childrenFieldError" role="alert">{childrenError}</small>}</section>
<section className="dayInfoCard"><div className="dayInfoTitle"><span className="dayInfoIcon staffIcon">👩‍🏫</span><div><h2>Personal som jobbar</h2><p>{day.staff.length} personer idag</p></div></div><div className="staffList">{day.staff.map(name=><div className="staffChip" key={name}><UserRound size={16}/><span>{name}</span><button aria-label={'Ta bort '+name+' från den här dagen'} title="Ta bort från dagen" onClick={()=>removeStaff(name)}><X size={15}/></button></div>)}</div><div className="addStaff"><input maxLength={60} value={newStaff} onChange={e=>setNewStaff(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addStaff()} placeholder="Skriv personalens namn"/><button onClick={addStaff}><Plus/></button></div></section></div></section><div className="scheduleBody"><div className="timelineScroll"><div className="timeline"><div className="hourLabels">{Array.from({length:12},(_,i)=><div className="hourLabel" key={i} style={{top:i*HOUR_HEIGHT}}>{clock(START+i*60)}</div>)}</div><div ref={trackAreaRef} className={(dayIsRed?"trackArea redDayTrack":"trackArea")+(dragging?" is-dragging":"")} onDragOver={e=>{e.preventDefault();setDragging(true);setHoverMinute(getMinute(e))}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHoverMinute(null)}} onDrop={onDrop}>
{Array.from({length:12},(_,i)=><div key={i} className="hourLine" style={{top:i*HOUR_HEIGHT}}/>)}
{placed.map(a=><div key={a.id} draggable={false} onPointerDown={e=>{e.preventDefault();touchDragRef.current={type:"move",id:a.id,startX:e.clientX,startY:e.clientY,moved:false};const bounds=e.currentTarget.getBoundingClientRect();setDragVisual({type:'move',sourceId:a.id,x:e.clientX,y:e.clientY,offsetX:e.clientX-bounds.left,offsetY:e.clientY-bounds.top,width:bounds.width,height:bounds.height,title:a.title,emoji:a.emoji,color:a.color,detail:clock(a.start)+'–'+clock(a.start+a.duration)});setDragging(true)}} onDragStart={e=>{e.dataTransfer.setData('text/plain',JSON.stringify({type:'move',id:a.id}));e.dataTransfer.effectAllowed='move';setDragging(true)}} onDragEnd={()=>{setDragging(false);setHoverMinute(null)}} onClick={()=>{if(suppressClickRef.current){suppressClickRef.current=false;return}openActivityEditor(a.id)}} className={'timeBlock '+a.color+(a.duration<=30?' shortBlock':'')+(selectedId===a.id?' chosen':'')+(dragVisual?.type==='move'&&dragVisual.sourceId===a.id?' drag-source':'')} title={a.title+(assignedStaff(a.staff).length?' · Ansvarig: '+assignedStaff(a.staff).join(', '):' · Ingen ansvarig vald')+' · Dra för att flytta aktiviteten'} style={{top:((a.start-START)/60)*HOUR_HEIGHT,height:Math.max(18,(a.duration/60)*HOUR_HEIGHT-3),left:'calc('+(a.col*100/a.total)+'% + 5px)',width:'calc('+(100/a.total)+'% - 10px)'}}><span className="blockEmoji">{a.emoji}</span><span className="blockText"><b>{a.title}</b><small>{clock(a.start)}–{clock(a.start+a.duration)}</small>{assignedStaff(a.staff).length>0&&<span className="blockStaff"><UserRound size={11}/> {assignedStaff(a.staff).join(", ")}</span>}</span><span className="blockGrip">⠿</span></div>)}
<>{dragVisual&&<div className={'dragGhost '+(dragVisual.color||'green')} style={{left:dragVisual.x,top:dragVisual.y,width:dragVisual.width,height:dragVisual.height,transform:'translate(-'+dragVisual.offsetX+'px,-'+dragVisual.offsetY+'px)'}}><span className="dragGhostEmoji">{dragVisual.emoji||"⭐"}</span><span className="dragGhostText"><b>{dragVisual.title}</b><small>{dragVisual.detail}</small></span></div>}</>{dragging&&hoverMinute!==null&&<div className="dropPreview" style={{top:((hoverMinute-START)/60)*HOUR_HEIGHT}}><span>{clock(hoverMinute)}</span></div>}
{!day.activities.length&&<div className="emptyTimeline"><span>👇</span><b>Dra hit en aktivitet</b><small>Välj en färgglad byggkloss till höger</small></div>}
</div></div></div>
<div className="scheduleLibrary"><section className="sideCard activityLibrary activityShelf"><div className="libraryHeading"><div><h2>🧩 Välj aktivitet</h2><p>Tryck för att lägga till – dra till önskad tid</p></div><span>👇</span></div><div className="activityTiles">{data.library.map(item=><div role="button" tabIndex={0} aria-label={'Lägg till '+item.title} className={'activityTile '+item.color+(dragVisual?.type==='library'&&dragVisual.sourceId===item.id?' drag-source':'')} key={item.id} draggable={false} onPointerDown={e=>{touchDragRef.current={type:"library",id:item.id,startX:e.clientX,startY:e.clientY,moved:false};const bounds=e.currentTarget.getBoundingClientRect();setDragVisual({type:'library',sourceId:item.id,x:e.clientX,y:e.clientY,offsetX:e.clientX-bounds.left,offsetY:e.clientY-bounds.top,width:bounds.width,height:bounds.height,title:item.title,emoji:item.emoji,color:item.color,detail:item.duration+' min'});setDragging(true)}} onDragStart={e=>{e.dataTransfer.setData('text/plain',JSON.stringify({type:'library',id:item.id}));e.dataTransfer.effectAllowed='copy';setDragging(true)}} onDragEnd={()=>{setDragging(false);setHoverMinute(null)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();addActivity(item,day.activities.length?Math.max(...day.activities.map(a=>a.start+a.duration)):START)}}} onClick={()=>{if(suppressClickRef.current){suppressClickRef.current=false;return}addActivity(item,day.activities.length?Math.max(...day.activities.map(a=>a.start+a.duration)):START)}}><button type="button" className="activityTileDelete" aria-label={'Ta bort '+item.title+' från aktivitetslistan'} title="Ta bort från aktivitetslistan" onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.preventDefault();e.stopPropagation();removeLibraryActivity(item)}}><Trash2 size={14}/></button><span className="tileEmoji">{item.emoji}</span><b>{item.title}</b><small>{item.duration} min</small></div>)}</div>{showAddActivity?<div className="newActivityForm"><div className="newActivityInputRow"><input autoFocus value={newActivity} onChange={e=>{const value=e.target.value;setNewActivity(value);setSuggestedEmoji(suggestActivityEmoji(value));setNewActivityEmoji('')}} onKeyDown={e=>e.key==='Enter'&&addOwnActivity()} placeholder="Vad ska aktiviteten heta?"/><button type="button" onClick={addOwnActivity} aria-label="Lägg till aktivitet"><Check/></button><button type="button" className="cancelAdd" onClick={()=>{setShowAddActivity(false);setNewActivity('');setSuggestedEmoji('');setNewActivityEmoji('')}} aria-label="Avbryt"><X/></button></div>{suggestedEmoji&&<div className="emojiSuggestion" role="status"><span className="emojiSuggestionIcon">{suggestedEmoji}</span><span>Förslag</span><div className="emojiSuggestionActions"><button type="button" className="acceptEmojiSuggestion" aria-label="Använd föreslagen emoji" title="Använd emoji" onClick={()=>{setNewActivityEmoji(suggestedEmoji);setSuggestedEmoji('')}}><Check size={15}/></button><button type="button" className="rejectEmojiSuggestion" aria-label="Avvisa emoji-förslaget" title="Avvisa förslag" onClick={()=>setSuggestedEmoji('')}><X size={15}/></button></div></div>}{newActivityEmoji&&<div className="emojiSuggestion acceptedEmoji" role="status"><span className="emojiSuggestionIcon">{newActivityEmoji}</span><span>Emoji vald</span><button type="button" className="rejectEmojiSuggestion" aria-label="Ångra emoji-val" title="Ångra" onClick={()=>setNewActivityEmoji('')}><X size={15}/></button></div>}</div>:<button className="addActivityButton" onClick={()=>setShowAddActivity(true)}><Plus/> Lägg till egen aktivitet</button>}</section></div></div></div>
</section><aside className="sideColumn"></aside></main>
{selected&&<div className="activityModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setActivityDraft(null);setSelectedId(null)}}}>
<section className="activityModal" role="dialog" aria-modal="true" aria-label="Ändra aktivitet">
<div className="editHeading"><h2>Ändra aktivitet</h2><button aria-label="Stäng" onClick={()=>{setActivityDraft(null);setSelectedId(null)}}><X/></button></div>
<div className="activityModalBody">
 <label>Aktivitetens namn<input type="text" maxLength={60} value={selected.title} aria-invalid={!!activityNameError} onChange={e=>updateSelected({title:e.target.value.slice(0,60)})}/>{activityNameError&&<small className="fieldError" role="alert">{activityNameError}</small>}</label><div className="selectedName"><span>{selected.emoji}</span><b>{selected.title}</b></div>
<div className="assignedStaffField"><span>Ansvarig personal</span><p>Välj en eller flera personer</p><div className="assignedStaffOptions">{availableStaff.map(name=><label key={name} className="assignedStaffOption"><input type="checkbox" checked={assignedStaff(selected.staff).includes(name)} onChange={e=>{const current=assignedStaff(selected.staff);updateSelected({staff:e.target.checked?[...current,name]:current.filter(person=>person!==name)})}}/><span>{name}</span></label>)}</div>{!availableStaff.length&&<small>Lägg till personal under ”Personal som jobbar” för att kunna välja ansvarig här.</small>}</div>
 <div className="emojiPickerField"><label htmlFor="activity-emoji-search">Sök bland emojis</label><input id="activity-emoji-search" type="search" value={emojiSearch} onChange={e=>setEmojiSearch(e.target.value)} placeholder="Sök t.ex. fotboll, hund, måla eller jul..."/><div className="emojiPickerResults">{visibleEmojiGroups.length?visibleEmojiGroups.map(group=><div className="emojiGroup" key={group.name}><b>{group.name}</b><div className="emojiPickerGrid">{group.items.split(' ').filter(Boolean).map(emoji=><button type="button" key={emoji} className={selected.emoji===emoji?'emojiChoice active':'emojiChoice'} aria-label={'Välj '+emoji} aria-pressed={selected.emoji===emoji} onClick={()=>updateSelected({emoji})}>{emoji}</button>)}</div></div>):<p className="emojiNoResults">Inga emojis hittades. Prova ett annat ord.</p>}</div></div>
 <label>Starttid<input type="text" inputMode="numeric" pattern="[0-2][0-9]:[0-5][0-9]" placeholder="HH:MM" defaultValue={clock(selected.start)} onBlur={e=>{const match=/^(\d{1,2}):([0-5]\d)$/.exec(e.target.value.trim());if(match){const h=Number(match[1]),m=Number(match[2]);if(h<=23){const adjusted=snap(h*60+m);updateSelected({start:adjusted});e.target.value=clock(adjusted)}else e.target.value=clock(selected.start)}else e.target.value=clock(selected.start)}}/></label><small className="timeInputHint">Starttider avrundas till närmaste 15 minuter och anpassas så att hela aktiviteten ryms före 18:00.</small>
 <label>Hur länge?<select value={selected.duration} onChange={e=>updateSelected({duration:Number(e.target.value)})}>{[15,30,45,60,90,120,150,180,240].map(n=><option key={n} value={n}>{n<60?n+' minuter':n%60===0?(n/60)+' '+(n===60?'timme':'timmar'):(Math.floor(n/60)+' '+(Math.floor(n/60)===1?'timme':'timmar')+' '+(n%60)+' minuter')}</option>)}</select></label>
  </div>
 <div className="activityModalActions"><button className="deleteActivity" onClick={()=>deleteSelectedActivity()}><Trash2 size={17}/> Ta bort från schemat</button><button className="doneActivity" onClick={commitSelectedActivity}><Check size={18}/> Spara ändringar</button></div>
</section></div>}
{showEditDay&&<div className="activityModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowEditDay(false)}}><section className="activityModal" role="dialog" aria-modal="true" aria-label="Ändra dag och datum"><div className="editHeading"><h2>Ändra dag</h2><button aria-label="Stäng" onClick={()=>setShowEditDay(false)}><X/></button></div><label>Datum<input type="date" value={editDayDate} onChange={e=>{setEditDayDate(e.target.value);setDayDateError('')}}/>{dayDateError&&<small className="fieldError" role="alert">{dayDateError}</small>}</label><label>Eget namn (valfritt)<input value={editDayLabel} onChange={e=>setEditDayLabel(e.target.value)} placeholder="Lämna tomt för att visa datumet"/></label><div className="activityModalActions"><button className="deleteActivity" onClick={()=>setShowEditDay(false)}>Avbryt</button><button className="doneActivity" onClick={saveEditedDay}><Check size={18}/> Spara</button></div></section></div>}{pinDialog&&<div className="activityModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPinDialog(false)}}><section className="activityModal" role="dialog" aria-modal="true" aria-label="PIN för att ta bort lov"><div className="editHeading"><h2>Ta bort {deleteTargetRef.current?.name||'lov'}</h2><button aria-label="Stäng" onClick={()=>{setPinDialog(false);deleteTargetRef.current=null;setPinValue('')}}><X/></button></div><p>Du är på väg att ta bort <b>{deleteTargetRef.current?.name||'lov'}</b> ({deleteTargetRef.current?.dateRange||'datum saknas'}). Ange PIN-koden för att fortsätta.</p><label>PIN-kod<input autoFocus type="text" inputMode="numeric" autoComplete="new-password" autoCapitalize="off" spellCheck={false} maxLength={8} value={pinValue} onChange={e=>{setPinValue(e.target.value.replace(/\D/g,'').slice(0,8));setPinError('')}} style={{WebkitTextSecurity:'disc'}}/></label>{pinError&&<p className="pinErrorBanner dialogPinError" role="alert">{pinError}</p>}<div className="activityModalActions"><button className="deleteActivity" onClick={()=>setPinDialog(false)}>Avbryt</button><button className="doneActivity" onClick={submitDeletePlan}>Fortsätt</button></div></section></div>}{confirmDialog&&<div className="activityModalBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)closeConfirm()}}><section className="activityModal confirmModal" role="dialog" aria-modal="true" aria-label={confirmDialog.title}><div className="editHeading"><h2>{confirmDialog.title}</h2><button aria-label="Stäng" onClick={closeConfirm}><X/></button></div><p>{confirmDialog.message}</p><div className="activityModalActions"><button className="deleteActivity" onClick={closeConfirm}>Avbryt</button><button className="doneActivity" onClick={()=>{const action=confirmDialog.onConfirm;closeConfirm();action?.()}}>Bekräfta</button></div></section></div>}{imagePreview&&<div className="activityModalBackdrop imagePreviewBackdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setImagePreview('')}}><section className="imagePreviewModal" role="dialog" aria-modal="true" aria-label="Förhandsvisning av bild"><div className="editHeading"><div><h2>Förhandsvisning</h2><p>Så här kommer lovplaneringen att se ut.</p></div><button aria-label="Stäng" onClick={()=>setImagePreview('')}><X/></button></div><div className="previewZoomControls"><button type="button" onClick={()=>setPreviewZoom(z=>Math.max(50,z-25))} aria-label="Zooma ut">−</button><span>{previewZoom}%</span><button type="button" onClick={()=>setPreviewZoom(z=>Math.min(300,z+25))} aria-label="Zooma in">+</button><button type="button" onClick={()=>setPreviewZoom(100)}>Anpassa</button></div><div className="imagePreviewFrame"><img style={{width:previewZoom+'%',maxWidth:'none'}} src={imagePreview} alt="Förhandsvisning av lovplaneringen"/></div>{downloadMessage&&<p className="downloadFeedback" role="status">{downloadMessage}</p>}<div className="activityModalActions"><button className="deleteActivity" onClick={()=>setImagePreview('')}>Tillbaka</button><button className="doneActivity" onClick={()=>{const link=document.createElement('a');link.download=imageFilename;link.href=imagePreview;link.click();setDownloadMessage('Nedladdningen har startats. Kontrollera Hämtade filer om den inte öppnas direkt.')}}><ImageDown size={18}/> Ladda ner bilden</button></div></section></div>}
</div>
}
