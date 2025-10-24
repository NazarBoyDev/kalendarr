// app.js — kalendar funksionalligi
const monthLabel = document.getElementById('monthLabel');
const grid = document.getElementById('grid');
const weekdaysEl = document.getElementById('weekdays');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const todayBtn = document.getElementById('today');
const addEventBtn = document.getElementById('addEvent');

const modalBg = document.getElementById('modalBg');
const modalTitle = document.getElementById('modalTitle');
const evtDateInput = document.getElementById('evtDate');
const evtTitleInput = document.getElementById('evtTitle');
const evtDescInput = document.getElementById('evtDesc');
const cancelBtn = document.getElementById('cancel');
const saveBtn = document.getElementById('saveEvt');
const deleteBtn = document.getElementById('deleteEvt');

const locale = {
  months: ['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'],
  weekdays: ['Du','Se','Chor','Pay','Ju','Sha','Yak'] // qisqartma
};

// state
let viewDate = new Date();
let events = loadEvents(); // object keyed by 'YYYY-MM-DD' -> array of events
let editingDate = null;
let editingEventIndex = null;

// render weekdays names
function renderWeekdays(){
  weekdaysEl.innerHTML = '';
  for(const wd of locale.weekdays){
    const el = document.createElement('div');
    el.textContent = wd;
    weekdaysEl.appendChild(el);
  }
}

// main render
function renderCalendar(){
  grid.innerHTML = '';
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  monthLabel.textContent = `${locale.months[month]} ${year}`;

  // first day of month
  const first = new Date(year, month, 1);
  const startDay = first.getDay(); // 0 - Sunday
  // we want week starting Monday? current labels start Du (Monday), but JS getDay 0=Sun
  // We'll map so that Monday index 0 in our grid: transform
  // Determine offset so that Monday (1) is first column. Our locale.weekdays starts with Du (Mon).
  // Compute weekday index where Monday=0:
  const offset = (first.getDay() + 6) % 7; // Monday -> 0

  // days in month
  const daysInMonth = new Date(year, month+1, 0).getDate();

  // previous month tail
  const prevDays = offset;
  const prevMonthLastDate = new Date(year, month, 0).getDate();

  // total cells = 6 weeks * 7 = 42
  const totalCells = 42;
  for(let i=0;i<totalCells;i++){
    const cell = document.createElement('div');
    cell.className = 'day';

    let dayNum, cellDate, other=false;
    if(i < prevDays){
      dayNum = prevMonthLastDate - prevDays + 1 + i;
      // previous month
      const prevMonth = new Date(year, month-1, dayNum);
      cellDate = prevMonth;
      other = true;
    } else if (i < prevDays + daysInMonth){
      dayNum = i - prevDays + 1;
      cellDate = new Date(year, month, dayNum);
    } else {
      dayNum = i - (prevDays + daysInMonth) + 1;
      const nextMonth = new Date(year, month+1, dayNum);
      cellDate = nextMonth;
      other = true;
    }

    const iso = toISO(cellDate);
    const numEl = document.createElement('div');
    numEl.className = 'num';
    numEl.textContent = dayNum;
    cell.appendChild(numEl);

    if(other) cell.classList.add('other');

    // highlight today
    const today = new Date();
    if(iso === toISO(today)){
      cell.classList.add('today');
    }

    // events
    const evts = events[iso] || [];
    if(evts.length){
      const evWrap = document.createElement('div');
      evWrap.className = 'events';
      evts.slice(0,3).forEach((e, idx) => {
        const ev = document.createElement('div');
        ev.className = 'event';
        ev.textContent = e.title;
        evWrap.appendChild(ev);
      });
      if(evts.length > 3){
        const more = document.createElement('div');
        more.style.fontSize='12px';
        more.style.color='#475569';
        more.textContent = `+${evts.length - 3} more`;
        evWrap.appendChild(more);
      }
      cell.appendChild(evWrap);
    }

    // click opens modal to add/edit
    cell.addEventListener('click', ()=>{
      openModalForDate(iso);
    });

    grid.appendChild(cell);
  }
}

// helper: iso yyyy-mm-dd
function toISO(d){
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const dd = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${dd}`;
}

// modal
function openModalForDate(iso){
  editingDate = iso;
  editingEventIndex = null;
  evtDateInput.value = iso;
  evtTitleInput.value = '';
  evtDescInput.value = '';
  deleteBtn.style.display = 'none';
  modalTitle.textContent = 'Yangi tadbir qo\'shish - ' + iso;
  modalBg.style.display = 'flex';
}

function openModalEdit(iso, idx){
  editingDate = iso;
  editingEventIndex = idx;
  const e = events[iso][idx];
  evtDateInput.value = iso;
  evtTitleInput.value = e.title;
  evtDescInput.value = e.desc || '';
  deleteBtn.style.display = 'inline-block';
  modalTitle.textContent = 'Tadbirni tahrirlash';
  modalBg.style.display = 'flex';
}

cancelBtn.addEventListener('click', ()=>{
  modalBg.style.display = 'none';
});

saveBtn.addEventListener('click', ()=>{
  const title = evtTitleInput.value.trim();
  const desc = evtDescInput.value.trim();
  if(!title){ alert('Iltimos, sarlavha kiriting.'); return; }
  if(!events[editingDate]) events[editingDate] = [];
  if(editingEventIndex === null){
    events[editingDate].push({ title, desc });
  } else {
    events[editingDate][editingEventIndex] = { title, desc };
  }
  saveEvents();
  modalBg.style.display = 'none';
  renderCalendar();
});

deleteBtn.addEventListener('click', ()=>{
  if(editingEventIndex === null) return;
  if(!confirm('Tadbirni o\'chirmoqchimisiz?')) return;
  events[editingDate].splice(editingEventIndex,1);
  if(events[editingDate].length === 0) delete events[editingDate];
  saveEvents();
  modalBg.style.display = 'none';
  renderCalendar();
});

// double-click on a day event to edit first event
grid.addEventListener('dblclick', (ev)=>{
  // find parent day
  let el = ev.target;
  while(el && !el.classList.contains('day')) el = el.parentElement;
  if(!el) return;
  // find date by reading its num and position: easier to compute iso by index
  const idx = Array.from(grid.children).indexOf(el);
  // compute date similarly to render logic
  // reconstruct using current viewDate
  const year = viewDate.getFullYear(), month = viewDate.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const prevMonthLastDate = new Date(year, month, 0).getDate();
  let cellDay;
  if(idx < offset){
    cellDay = new Date(year, month-1, prevMonthLastDate - offset + 1 + idx);
  } else if (idx < offset + daysInMonth){
    cellDay = new Date(year, month, idx - offset + 1);
  } else {
    cellDay = new Date(year, month+1, idx - (offset + daysInMonth) + 1);
  }
  const iso = toISO(cellDay);
  if(events[iso] && events[iso].length){
    openModalEdit(iso, 0);
  }
});

// navigation
prevBtn.addEventListener('click', ()=>{
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderCalendar();
});
nextBtn.addEventListener('click', ()=>{
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderCalendar();
});
todayBtn.addEventListener('click', ()=>{
  viewDate = new Date();
  renderCalendar();
});
addEventBtn.addEventListener('click', ()=>{
  openModalForDate(toISO(new Date()));
});

// events persistence
function loadEvents(){
  try{
    const raw = localStorage.getItem('mini_calendar_events_v1');
    return raw ? JSON.parse(raw) : {};
  }catch(e){
    console.error('Load events error', e);
    return {};
  }
}
function saveEvents(){
  try{
    localStorage.setItem('mini_calendar_events_v1', JSON.stringify(events));
  }catch(e){
    console.error('Save events error', e);
  }
}

// initial render
renderWeekdays();
renderCalendar();
