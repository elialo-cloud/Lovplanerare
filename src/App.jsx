import { useEffect, useMemo, useState } from 'react'
import {
  Plus, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, Trash2, Pencil, X, GripVertical, Sparkles, Copy,
  Sun, Palette, Dumbbell, Puzzle, Utensils, TreePine, Music,
  MoreHorizontal, Check, CalendarPlus, ImageDown
} from 'lucide-react'

const START_HOUR = 7
const END_HOUR = 18
const SLOT_HEIGHT = 42
const DAY_MINUTES = (END_HOUR - START_HOUR) * 60

const starterLibrary = [
  { id: 'outside', title: 'Utelek', detail: 'Lekar, fotboll, hinderbana', icon: 'sun', color: 'blue', duration: 90 },
  { id: 'create', title: 'Skapande', detail: 'Pyssel, målning, pärlor', icon: 'palette', color: 'orange', duration: 60 },
  { id: 'movement', title: 'Rörelse', detail: 'Sport, dans, tävlingar', icon: 'dumbbell', color: 'green', duration: 60 },
  { id: 'inside', title: 'Inomhuslek', detail: 'Lego, spel, bygglek', icon: 'puzzle', color: 'purple', duration: 60 },
  { id: 'food', title: 'Mat & bak', detail: 'Mellanmål, bakning', icon: 'food', color: 'yellow', duration: 60 },
  { id: 'nature', title: 'Utflykt', detail: 'Upptäck närområdet', icon: 'tree', color: 'green', duration: 120 },
  { id: 'music', title: 'Musik', detail: 'Sång, rytmik, disco', icon: 'music', color: 'pink', duration: 60 }
]

const iconMap = {
  sun: Sun, palette: Palette, dumbbell: Dumbbell, puzzle: Puzzle,
  food: Utensils, tree: TreePine, music: Music, other: Sparkles
}

const makeDay = (number) => ({
  id: crypto.randomUUID(),
  title: ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag', 'Söndag'][((number - 1) % 7)],
  date: '',
  activities: []
})

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem('lovplanerare-v1'))
    if (Array.isArray(saved?.days) && saved.days.length) {
      const days = saved.days.filter(Boolean).map((day, index) => ({
        ...day,
        id: day.id || crypto.randomUUID(),
        title: typeof day.title === 'string' && day.title ? day.title : `Dag ${index + 1}`,
        date: typeof day.date === 'string' ? day.date : '',
        activities: Array.isArray(day.activities) ? day.activities.filter(Boolean) : []
      }))
      if (days.length) return { title: typeof saved.title === 'string' ? saved.title : 'Nytt lov', days }
    }
  } catch { /* Start with a blank plan if saved data is unreadable. */ }
  return { title: 'Nytt lov', days: [makeDay(1), makeDay(2), makeDay(3), makeDay(4), makeDay(5)] }
}

function timeLabel(minutes) {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function Icon({ name, size = 17 }) {
  const Component = iconMap[name] || Sparkles
  return <Component size={size} strokeWidth={1.9} />
}

export default function App() {
  const [plan, setPlan] = useState(readSaved)
  const [library, setLibrary] = useState(starterLibrary)
  const [activeDay, setActiveDay] = useState(0)
  const [editing, setEditing] = useState(null)
  const [addingDay, setAddingDay] = useState(false)
  const [newDayName, setNewDayName] = useState('')
  const [newDayDate, setNewDayDate] = useState('')
  const [periodStart, setPeriodStart] = useState(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` })
  const [periodLength, setPeriodLength] = useState(5)
  const [addingActivity, setAddingActivity] = useState(false)
  const [newActivity, setNewActivity] = useState({ title: '', detail: '', color: 'blue', duration: 60 })
  const [dragging, setDragging] = useState(null)
  const [dropPreview, setDropPreview] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    localStorage.setItem('lovplanerare-v1', JSON.stringify(plan))
  }, [plan])

  const days = plan.days
  const selectedDay = days[Math.min(activeDay, days.length - 1)]

  const updateDay = (dayId, updater) => {
    setPlan(current => ({
      ...current,
      days: current.days.map(day => day.id === dayId ? updater(day) : day)
    }))
  }

  const addDay = () => {
    const day = makeDay(days.length + 1)
    day.date = newDayDate
    if (newDayName.trim()) { day.title = newDayName.trim(); day.titleEdited = true }
    else if (newDayDate) day.title = new Date(newDayDate + 'T12:00:00').toLocaleDateString('sv-SE', { weekday: 'long' }).replace(/^./, c => c.toUpperCase())
    setPlan(current => ({ ...current, days: [...current.days, day] }))
    setActiveDay(days.length)
    setNewDayName('')
    setNewDayDate('')
    setAddingDay(false)
  }

  const createPeriod = () => {
    if (!periodStart) { setNotice('Välj första datumet först.'); return }
    if (days.some(day => day.activities.length) && !window.confirm('Det finns redan aktiviteter i planeringen. Vill du ersätta dagarna och deras aktiviteter?')) return
    const [year, month, date] = periodStart.split('-').map(Number)
    const start = new Date(year, month - 1, date, 12)
    const nextDays = Array.from({ length: periodLength }, (_, index) => {
      const current = new Date(start)
      current.setDate(start.getDate() + index)
      const iso = `${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,'0')}-${String(current.getDate()).padStart(2,'0')}`
      const weekday = current.toLocaleDateString('sv-SE', { weekday: 'long' }).replace(/^./, c => c.toUpperCase())
      return { id: crypto.randomUUID(), title: weekday, titleEdited: false, date: iso, activities: [] }
    })
    setPlan(current => ({ ...current, days: nextDays }))
    setActiveDay(0)
    setNotice(`${periodLength} separata dagar skapade.`)
  }
  const removeDay = (dayId) => {
    if (days.length === 1) {
      setNotice('Planeringen behöver ha minst en dag.')
      return
    }
    const index = days.findIndex(day => day.id === dayId)
    setPlan(current => ({ ...current, days: current.days.filter(day => day.id !== dayId) }))
    setActiveDay(Math.max(0, Math.min(index, days.length - 2)))
  }

  const getDropPosition = (event) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const offsetY = Math.max(0, Math.min(event.clientY - rect.top, rect.height))
    const slot = Math.max(0, Math.min((DAY_MINUTES / 30) - 1, Math.round(offsetY / (SLOT_HEIGHT / 2))))
    const start = START_HOUR * 60 + slot * 30
    const lane = event.clientX - rect.left < rect.width / 2 ? 0 : 1
    return { start, lane, top: slot * (SLOT_HEIGHT / 2) }
  }

  const addActivityToDay = (dayId, item, start, lane = 0) => {
    const activity = {
      id: crypto.randomUUID(),
      title: item.title,
      detail: item.detail || '',
      color: item.color || 'blue',
      icon: item.icon || 'other',
      start: Math.max(START_HOUR * 60, Math.min(start, END_HOUR * 60 - 30)),
      duration: Number(item.duration) || 60,
      lane
    }
    updateDay(dayId, day => ({ ...day, activities: [...day.activities, activity] }))
  }

  const onDrop = (event, dayId) => {
    event.preventDefault()
    const { start, lane } = getDropPosition(event)
    setDropPreview(null)
    const raw = event.dataTransfer.getData('text/plain')
    if (!raw) return
    let payload
    try { payload = JSON.parse(raw) } catch { return }
    if (payload.type === 'library') {
      const item = library.find(entry => entry.id === payload.id)
      if (item) addActivityToDay(dayId, item, start, lane)
    } else if (payload.type === 'activity') {
      const sourceDay = days.find(day => day.activities.some(a => a.id === payload.id))
      const activity = sourceDay?.activities.find(a => a.id === payload.id)
      if (!activity) return
      if (sourceDay.id === dayId) {
        updateDay(dayId, day => ({ ...day, activities: day.activities.map(a => a.id === activity.id ? { ...a, start, lane } : a) }))
      } else {
        updateDay(sourceDay.id, day => ({ ...day, activities: day.activities.filter(a => a.id !== activity.id) }))
        updateDay(dayId, day => ({ ...day, activities: [...day.activities, { ...activity, start, lane }] }))
      }
    }
    setDragging(null)
  }

  const saveEdited = () => {
    if (!editing?.title.trim()) return
    updateDay(editing.dayId, day => ({
      ...day,
      activities: day.activities.map(activity => activity.id === editing.id ? {
        ...activity,
        title: editing.title.trim(),
        detail: editing.detail,
        start: Number(editing.start),
        duration: Number(editing.duration),
        color: editing.color
      } : activity)
    }))
    setEditing(null)
  }

  const addLibraryItem = () => {
    if (!newActivity.title.trim()) return
    setLibrary(current => [...current, {
      ...newActivity,
      id: crypto.randomUUID(),
      icon: 'other',
      detail: newActivity.detail.trim(),
      duration: Number(newActivity.duration)
    }])
    setNewActivity({ title: '', detail: '', color: 'blue', duration: 60 })
    setAddingActivity(false)
  }

  const copyDay = () => {
    const copy = {
      ...selectedDay,
      id: crypto.randomUUID(),
      title: `${selectedDay.title} (kopia)`,
      activities: selectedDay.activities.map(activity => ({ ...activity, id: crypto.randomUUID() }))
    }
    setPlan(current => ({ ...current, days: [...current.days, copy] }))
    setActiveDay(days.length)
  }

  const exportPlanImage = () => {
    const dayWidth = 340, left = 72, top = 118, hourHeight = 54
    const dayHeight = (END_HOUR - START_HOUR) * hourHeight
    const width = left + days.length * dayWidth + 32, height = top + dayHeight + 48
    const canvas = document.createElement('canvas')
    canvas.width = width * 2; canvas.height = height * 2
    const ctx = canvas.getContext('2d'); ctx.scale(2, 2)
    ctx.fillStyle = '#f6f7f5'; ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#294b35'; ctx.font = '700 25px Arial'; ctx.fillText(plan.title || 'Lovplanering', 28, 42)
    ctx.fillStyle = '#718078'; ctx.font = '12px Arial'; ctx.fillText(days.length + ' dagar · ' + allActivities + ' aktiviteter', 28, 65)
    const tones = { blue:['#eaf2fa','#477eae'], orange:['#fbf0e5','#b8783d'], green:['#eaf4ec','#4d8761'], purple:['#f1edf7','#8265a4'], yellow:['#f8f3df','#a78a37'], pink:['#f8edf1','#b56e88'] }
    days.forEach((day, index) => {
      const x = left + index * dayWidth
      ctx.fillStyle = '#fff'; ctx.fillRect(x, 82, dayWidth - 10, dayHeight + 36)
      ctx.fillStyle = '#294b35'; ctx.font = 'bold 15px Arial'; ctx.fillText(day.title || ('Dag ' + (index + 1)), x + 12, 104)
      ctx.fillStyle = '#7b887e'; ctx.font = '11px Arial'
      ctx.fillText(day.date ? new Date(day.date + 'T12:00:00').toLocaleDateString('sv-SE', { day:'numeric', month:'long', year:'numeric' }) : 'Datum ej valt', x + 12, 121)
      for (let h = 0; h <= END_HOUR - START_HOUR; h++) {
        const y = top + h * hourHeight; ctx.strokeStyle = '#e5ebe5'; ctx.lineWidth = 1
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dayWidth - 10, y); ctx.stroke()
        if (h < END_HOUR - START_HOUR) { ctx.fillStyle = '#89958c'; ctx.font = '10px Arial'; ctx.fillText(String(START_HOUR + h).padStart(2,'0') + ':00', x + 5, y + 12) }
      }
      day.activities.forEach(activity => {
        const lane = activity.lane === 1 ? 1 : 0, activityX = x + 58 + lane * 132, activityW = 126
        const activityY = top + ((activity.start - START_HOUR * 60) / 60) * hourHeight + 3
        const activityH = Math.max(28, activity.duration / 60 * hourHeight - 6), pair = tones[activity.color] || tones.blue
        ctx.fillStyle = pair[0]; ctx.strokeStyle = pair[1]; ctx.lineWidth = 1
        ctx.beginPath(); ctx.roundRect(activityX, activityY, activityW, activityH, 6); ctx.fill(); ctx.stroke()
        ctx.save(); ctx.beginPath(); ctx.rect(activityX + 6, activityY + 4, activityW - 12, 17); ctx.clip()
        ctx.fillStyle = '#344138'; ctx.font = 'bold 11px Arial'; ctx.fillText(activity.title, activityX + 7, activityY + 16); ctx.restore()
        ctx.fillStyle = '#738277'; ctx.font = '9px Arial'; ctx.fillText(timeLabel(activity.start) + '–' + timeLabel(activity.start + activity.duration), activityX + 7, activityY + 29)
      })
    })
    canvas.toBlob(blob => {
      if (!blob) { setNotice('Kunde inte skapa bilden. Försök igen.'); return }
      const url = URL.createObjectURL(blob), link = document.createElement('a')
      link.href = url; link.download = (plan.title || 'lovplanering').trim().replace(/[^a-z0-9åäö_-]+/gi, '-') + '.png'
      link.click(); URL.revokeObjectURL(url); setNotice('Planeringen har sparats som PNG-bild.')
    }, 'image/png')
  }

  const allActivities = useMemo(() => days.reduce((sum, day) => sum + day.activities.length, 0), [days])

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Lovplanerare startsida">
          <span className="brand-mark"><CalendarDays size={20} /></span>
          <span>lov<span className="brand-light">planerare</span></span>
        </a>
        <div className="topbar-right">
          <span className="save-status"><span className="save-dot" /> Sparas automatiskt</span>
          <button className="button button-outline button-small" onClick={exportPlanImage}><ImageDown size={14} /> Spara som bild</button>
          <button className="button button-dark button-small" onClick={() => window.print()}>
            Skriv ut <span className="button-arrow">↗</span>
          </button>
        </div>
      </header>

      <main id="top" className="main-content">
        <section className="intro">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> PLANERA TILLSAMMANS</div>
            <input className="plan-title" value={plan.title} aria-label="Planeringens namn"
              onChange={event => setPlan(current => ({ ...current, title: event.target.value }))} />
            <p className="intro-copy">Bygg lovdagarna precis som ni vill ha dem. Dra in aktiviteter, flytta runt och gör planeringen till er.</p>
          </div>
          <div className="stats">
            <div className="stat"><strong>{days.length}</strong><span>planerade dagar</span></div>
            <div className="stat-divider" />
            <div className="stat"><strong>{allActivities}</strong><span>aktiviteter</span></div>
          </div>
        </section>

        <div className="workspace">
          <aside className="library-panel">
            <div className="panel-heading">
              <div><span className="section-kicker">BYGGSTENAR</span><h2>Aktiviteter</h2></div>
              <button className="icon-button add-library" onClick={() => setAddingActivity(true)} title="Skapa egen aktivitet"><Plus size={19} /></button>
            </div>
            <p className="panel-hint">Dra en aktivitet till schemat för att lägga in den.</p>
            <div className="library-list">
              {library.map(item => (
                <div className="library-item" key={item.id} draggable
                  onDragStart={event => { event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'library', id: item.id })); event.dataTransfer.effectAllowed = 'copy' }}>
                  <span className={`activity-icon ${item.color}`}><Icon name={item.icon} /></span>
                  <span className="library-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
                  <span className="duration-tag">{item.duration} min</span>
                  <GripVertical className="grip" size={16} />
                </div>
              ))}
            </div>
            <button className="add-custom" onClick={() => setAddingActivity(true)}><Plus size={16} /> Skapa egen byggsten</button>
            <div className="library-tip"><Sparkles size={16} /><span>Tips: Skapa byggstenar som passar just ert fritids. De finns kvar när ni planerar nästa lov.</span></div>
          </aside>

          <section className="planner-panel">
            <div className="planner-header">
              <div><span className="section-kicker">ER PLANERING</span><h2>Lovets dagar</h2></div>
              <button className="button button-outline button-small" onClick={copyDay}><Copy size={15} /> Kopiera dag</button>
            </div>
            <div className="period-picker">
              <label className="period-date">Startdatum<input type="date" value={periodStart} onChange={event => setPeriodStart(event.target.value)} /></label>
              <label className="period-count">Antal dagar<select value={periodLength} onChange={event => setPeriodLength(Number(event.target.value))}>
                {Array.from({ length: 14 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} {index === 0 ? 'dag' : 'dagar'}</option>)}
              </select></label>
              <button className="button button-dark create-period" onClick={createPeriod}>Skapa dagar</button>
            </div>
            <div className="day-strip">
              <div className="day-tabs">
                {days.map((day, index) => (
                  <button key={day.id} className={`day-tab ${activeDay === index ? 'active' : ''}`} onClick={() => setActiveDay(index)}>
                    <span className="day-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="day-name">{day.title}</span>
                    {day.date && <span className="day-date">{new Date(day.date + 'T12:00:00').toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })}</span>}
                    <span className="day-count">{day.activities.length}</span>
                  </button>
                ))}
              </div>
              <button className="add-day-button" onClick={() => setAddingDay(true)}><Plus size={17} /><span>Lägg till dag</span></button>
            </div>

            {selectedDay && <div className="selected-day-heading">
              <div className="selected-day-info">
                <div><h3>{selectedDay.title}</h3><span>{selectedDay.activities.length === 0 ? 'Dagen är redo att planeras' : `${selectedDay.activities.length} aktiviteter inlagda`}</span></div>
                <label className="date-field">Datum<input type="date" value={selectedDay.date || ''} onChange={event => {
                  const date = event.target.value
                  updateDay(selectedDay.id, day => ({ ...day, date, title: date && !day.titleEdited ? new Date(date + 'T12:00:00').toLocaleDateString('sv-SE', { weekday: 'long' }).replace(/^./, c => c.toUpperCase()) : day.title }))
                }} /></label>
              </div>
              <div className="day-actions">
                <button className="icon-button" title="Ta bort dag" onClick={() => removeDay(selectedDay.id)}><Trash2 size={16} /></button>
              </div>
            </div>}

            {selectedDay && <div className="schedule-scroll">
              <div className="schedule">
                <div className="time-column">
                  {Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, index) => (
                    <div className="time-label" key={index}>{timeLabel((START_HOUR + index) * 60)}</div>
                  ))}
                </div>
                <div className="day-track" onDragOver={event => { event.preventDefault(); const p = getDropPosition(event); setDropPreview(p) }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDropPreview(null) }} onDrop={event => onDrop(event, selectedDay.id)}>
                  {Array.from({ length: (END_HOUR - START_HOUR) * 2 }, (_, index) => (
                    <div className={`time-slot ${index % 2 === 0 ? 'hour-slot' : 'half-slot'}`} key={index}>
                      {index % 2 === 0 && <span className="slot-hover-time">{timeLabel(START_HOUR * 60 + index * 30)}</span>}
                    </div>
                  ))}
                  {selectedDay.activities.map(activity => {
                    const top = ((activity.start - START_HOUR * 60) / 30) * (SLOT_HEIGHT / 2)
                    const height = Math.max(30, (activity.duration / 30) * (SLOT_HEIGHT / 2) - 4)
                    const lane = activity.lane === 1 ? 1 : 0
                    return <div key={activity.id} className={`planned-activity ${activity.color}`}
                      style={{ top: `${top + 2}px`, height: `${height}px`, left: lane ? 'calc(50% + 3px)' : '7px', right: lane ? '7px' : 'calc(50% + 3px)' }} draggable
                      onDragStart={event => { event.dataTransfer.setData('text/plain', JSON.stringify({ type: 'activity', id: activity.id })); event.dataTransfer.effectAllowed = 'move'; setDragging(activity.id) }}
                      onDragEnd={() => setDragging(null)}
                      onClick={() => setEditing({ ...activity, dayId: selectedDay.id })}
                      title="Klicka för att redigera • Dra för att flytta">
                      <span className="planned-icon"><Icon name={activity.icon} size={15} /></span>
                      <span className="planned-copy"><strong>{activity.title}</strong><small>{timeLabel(activity.start)}–{timeLabel(activity.start + activity.duration)}</small></span>
                      <Pencil size={13} className="planned-edit" />
                    </div>
                  })}
                  {dropPreview && <div className="drop-preview" style={{ top: `${dropPreview.top + 1}px`, left: dropPreview.lane ? '50%' : '0' }}><span>{timeLabel(dropPreview.start)}</span></div>}
                  {selectedDay.activities.length === 0 && <div className="empty-hint"><span className="empty-plus"><Plus size={18} /></span><strong>Här börjar planeringen</strong><span>Dra en byggsten hit</span></div>}
                </div>
              </div>
            </div>}
            <div className="schedule-footer"><Clock3 size={14} /> Visar 07:00–18:00 <span>·</span> Dra aktiviteter för att flytta dem <span>·</span> Klicka för att redigera</div>
          </section>
        </div>
        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')}><X size={14} /></button></div>}
        <footer className="page-footer"><span>Lovplanerare</span><span>Enklare planering. Roligare lov.</span></footer>
      </main>

      {addingDay && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setAddingDay(false)}>
        <form className="modal" onSubmit={event => { event.preventDefault(); addDay() }}>
          <div className="modal-top"><div><span className="section-kicker">UTÖKA PLANERINGEN</span><h2>Lägg till en dag</h2></div><button type="button" className="icon-button" onClick={() => setAddingDay(false)}><X size={18} /></button></div>
          <label>Datum <span className="optional">(valfritt)</span><input type="date" value={newDayDate} onChange={event => setNewDayDate(event.target.value)} /></label>
          <label>Dagens namn <span className="optional">(valfritt – hämtas från datumet)</span><input autoFocus value={newDayName} onChange={event => setNewDayName(event.target.value)} placeholder={`Dag ${days.length + 1} eller t.ex. Måndag`} /></label>
          <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setAddingDay(false)}>Avbryt</button><button className="button button-dark" type="submit"><Plus size={16} /> Lägg till dag</button></div>
        </form>
      </div>}

      {addingActivity && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setAddingActivity(false)}>
        <form className="modal" onSubmit={event => { event.preventDefault(); addLibraryItem() }}>
          <div className="modal-top"><div><span className="section-kicker">BYGG EGET</span><h2>Ny byggsten</h2></div><button type="button" className="icon-button" onClick={() => setAddingActivity(false)}><X size={18} /></button></div>
          <label>Namn<input autoFocus required value={newActivity.title} onChange={event => setNewActivity(current => ({ ...current, title: event.target.value }))} placeholder="T.ex. Skattjakt" /></label>
          <label>Kort beskrivning<input value={newActivity.detail} onChange={event => setNewActivity(current => ({ ...current, detail: event.target.value }))} placeholder="Vad ska ni göra?" /></label>
          <div className="form-row">
            <label>Ungefärlig längd<select value={newActivity.duration} onChange={event => setNewActivity(current => ({ ...current, duration: event.target.value }))}><option value="30">30 minuter</option><option value="60">1 timme</option><option value="90">1,5 timmar</option><option value="120">2 timmar</option><option value="180">3 timmar</option></select></label>
            <label>Färg<select value={newActivity.color} onChange={event => setNewActivity(current => ({ ...current, color: event.target.value }))}><option value="blue">Blå</option><option value="orange">Orange</option><option value="green">Grön</option><option value="purple">Lila</option><option value="yellow">Gul</option><option value="pink">Rosa</option></select></label>
          </div>
          <div className="modal-actions"><button type="button" className="button button-outline" onClick={() => setAddingActivity(false)}>Avbryt</button><button className="button button-dark" type="submit"><Plus size={16} /> Skapa byggsten</button></div>
        </form>
      </div>}

      {editing && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setEditing(null)}>
        <form className="modal" onSubmit={event => { event.preventDefault(); saveEdited() }}>
          <div className="modal-top"><div><span className="section-kicker">ÄNDRA AKTIVITET</span><h2>Redigera byggsten</h2></div><button type="button" className="icon-button" onClick={() => setEditing(null)}><X size={18} /></button></div>
          <label>Namn<input autoFocus required value={editing.title} onChange={event => setEditing(current => ({ ...current, title: event.target.value }))} /></label>
          <label>Beskrivning<input value={editing.detail} onChange={event => setEditing(current => ({ ...current, detail: event.target.value }))} /></label>
          <div className="form-row">
            <label>Starttid<input type="time" min="07:00" max="17:30" step="1800" value={timeLabel(editing.start)} onChange={event => { const [h,m] = event.target.value.split(':').map(Number); setEditing(current => ({ ...current, start: h * 60 + m })) }} /></label>
            <label>Längd<select value={editing.duration} onChange={event => setEditing(current => ({ ...current, duration: Number(event.target.value) }))}><option value="30">30 minuter</option><option value="60">1 timme</option><option value="90">1,5 timmar</option><option value="120">2 timmar</option><option value="180">3 timmar</option><option value="240">4 timmar</option></select></label>
          </div>
          <label>Färg<select value={editing.color} onChange={event => setEditing(current => ({ ...current, color: event.target.value }))}><option value="blue">Blå</option><option value="orange">Orange</option><option value="green">Grön</option><option value="purple">Lila</option><option value="yellow">Gul</option><option value="pink">Rosa</option></select></label>
          <div className="modal-actions split-actions"><button type="button" className="button button-danger" onClick={() => { updateDay(editing.dayId, day => ({ ...day, activities: day.activities.filter(a => a.id !== editing.id) })); setEditing(null) }}><Trash2 size={15} /> Ta bort</button><div><button type="button" className="button button-outline" onClick={() => setEditing(null)}>Avbryt</button><button className="button button-dark" type="submit"><Check size={16} /> Spara</button></div></div>
        </form>
      </div>}
    </div>
  )
}