const dateLabel = document.getElementById('dateLabel');
const dayCards = document.getElementById('dayCards');
const headerTitle = document.getElementById('headerTitle');
const canvas = document.getElementById('scheduleCanvas');
const ctx = canvas.getContext('2d');

const eventForm = document.getElementById('eventForm');
const addEventBtn = document.getElementById('addEventBtn');
const habitForm = document.getElementById('habitForm');
const toggleHabitForm = document.getElementById('toggleHabitForm');
const habitList = document.getElementById('habitList');

const pointCount = document.getElementById('pointCount');
const petMood = document.getElementById('petMood');
const aiInput = document.getElementById('aiInput');
const aiSendBtn = document.getElementById('aiSendBtn');
const aiLog = document.getElementById('aiLog');

const now = new Date();
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let selectedDay = now.getDay();

dateLabel.textContent = now.toDateString();

let points = 0;
let idSeq = 10;

const oneTimeEventsByDay = {
  0: [],
  1: [{ id: 1, label: 'Team sync', start: 9, duration: 0.8, priority: 'default', color: '#d8e9ff', notes: 'share wins' }],
  2: [{ id: 2, label: 'Dentist', start: 17.5, duration: 1, priority: 'top', color: '#ffd7df', notes: 'bring insurance card' }],
  3: [{ id: 3, label: '1:1 Meeting', start: 14, duration: 1, priority: 'default', color: '#d8e9ff', notes: '' }],
  4: [],
  5: [{ id: 4, label: 'Dinner with Sam', start: 18.5, duration: 1.2, priority: 'default', color: '#e5dcff', notes: '' }],
  6: [],
};

const habits = [
  { id: 5, name: 'Morning Workout', start: 7.5, duration: 1, priority: 'top', color: '#ffd7df', days: [1, 2, 3, 4, 6], completedToday: false },
  { id: 6, name: 'Read 20 min', start: 21, duration: 0.5, priority: 'default', color: '#d8f1e4', days: [0, 1, 2, 3, 4, 5, 6], completedToday: false },
];

const hourStart = 6;
const hourEnd = 23;
const leftPad = 54;
const topPad = 14;
const rowH = (canvas.height - topPad * 2) / (hourEnd - hourStart);

let drag = null;
let suppressClick = false;

function minutesToHour(timeStr) {
  const [hh, mm] = timeStr.split(':').map(Number);
  return hh + (mm / 60);
}

function currentSchedule() {
  const events = oneTimeEventsByDay[selectedDay] || [];
  const habitBlocks = habits
    .filter((habit) => habit.days.includes(selectedDay))
    .map((habit) => ({
      id: habit.id,
      label: habit.name,
      start: habit.start,
      duration: habit.duration,
      priority: habit.priority,
      color: habit.color,
      notes: 'Habit',
      source: 'habit',
    }));

  return [
    ...events.map((evt) => ({ ...evt, source: 'event' })),
    ...habitBlocks,
  ].sort((a, b) => a.start - b.start);
}

function renderDayCards() {
  dayCards.innerHTML = '';

  for (let offset = -2; offset <= 2; offset += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + offset);
    const cardDay = d.getDay();

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `day-card ${cardDay === selectedDay ? 'current' : ''}`;
    card.innerHTML = `<strong>${dayNames[cardDay]}</strong><br>${d.getDate()}`;
    card.onclick = () => {
      selectedDay = cardDay;
      renderDayCards();
      renderHabits();
      drawSchedule();
    };
    dayCards.appendChild(card);
  }
}

function renderHabits() {
  habitList.innerHTML = '';

  habits.forEach((habit) => {
    const li = document.createElement('li');
    li.className = 'habit-item';

    const dayText = habit.days.map((d) => dayNames[d]).join(', ');
    li.innerHTML = `
      <div>
        <strong>${habit.name}</strong><br>
        <small>${dayText}</small><br>
        <small>${habit.priority === 'top' ? 'Alarm' : 'Notification'} • ${habit.start.toFixed(2)}h</small>
      </div>
    `;

    const controls = document.createElement('div');
    const complete = document.createElement('button');
    complete.textContent = habit.completedToday ? 'Completed' : 'Complete +5';
    complete.disabled = habit.completedToday;
    complete.onclick = () => {
      habit.completedToday = true;
      points += 5;
      pointCount.textContent = String(points);
      petMood.textContent = points >= 25 ? '🐱' : '🐶';
      renderHabits();
    };

    const editPriority = document.createElement('button');
    editPriority.textContent = 'Toggle Priority';
    editPriority.onclick = () => {
      habit.priority = habit.priority === 'top' ? 'default' : 'top';
      habit.color = habit.priority === 'top' ? '#ffd7df' : '#d8f1e4';
      renderHabits();
      drawSchedule();
    };

    controls.append(complete, editPriority);
    li.appendChild(controls);
    habitList.appendChild(li);
  });
}

function yFromHour(hour) {
  return topPad + (hour - hourStart) * rowH;
}

function drawSchedule() {
  const items = currentSchedule();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#9ea3ba';
  ctx.font = '11px sans-serif';

  for (let h = hourStart; h <= hourEnd; h += 1) {
    const y = yFromHour(h);
    ctx.strokeStyle = '#eee8f5';
    ctx.beginPath();
    ctx.moveTo(leftPad, y);
    ctx.lineTo(canvas.width - 10, y);
    ctx.stroke();
    ctx.fillText(`${String(h).padStart(2, '0')}:00`, 8, y + 4);
  }

  items.forEach((item) => {
    const y = yFromHour(item.start);
    const h = item.duration * rowH;
    item._rect = { x: leftPad + 2, y, w: canvas.width - leftPad - 14, h };

    ctx.fillStyle = item.color;
    ctx.fillRect(item._rect.x, y, item._rect.w, h);

    ctx.strokeStyle = item.priority === 'top' ? '#e590a4' : '#9ec6af';
    ctx.strokeRect(item._rect.x, y, item._rect.w, h);

    ctx.fillStyle = '#4a4f6d';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${item.label} ${item.priority === 'top' ? '⏰' : '🔔'}`, item._rect.x + 8, y + 16);
    ctx.font = '10px sans-serif';
    ctx.fillText(item.notes || item.source, item._rect.x + 8, y + 30);

    ctx.fillStyle = '#5f6588';
    ctx.fillRect(item._rect.x + item._rect.w - 18, y + h - 7, 12, 3);
  });

  canvas._items = items;
}

function findCanvasItem(x, y) {
  const items = canvas._items || [];
  return items.find((item) => x >= item._rect.x && x <= item._rect.x + item._rect.w && y >= item._rect.y && y <= item._rect.y + item._rect.h);
}

function updateSourceItem(item, updates) {
  if (item.source === 'event') {
    const dayEvents = oneTimeEventsByDay[selectedDay];
    const evt = dayEvents.find((d) => d.id === item.id);
    if (evt) Object.assign(evt, updates);
  } else {
    const habit = habits.find((d) => d.id === item.id);
    if (habit) Object.assign(habit, updates);
  }
}

canvas.addEventListener('mousedown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const item = findCanvasItem(x, y);
  if (!item) return;

  drag = {
    item,
    mode: y > item._rect.y + item._rect.h - 12 ? 'resize' : 'move',
    startY: y,
    originStart: item.start,
    originDur: item.duration,
  };
  suppressClick = false;
});

canvas.addEventListener('mousemove', (e) => {
  if (!drag) return;

  const r = canvas.getBoundingClientRect();
  const y = e.clientY - r.top;
  const deltaHour = (y - drag.startY) / rowH;
  suppressClick = true;

  if (drag.mode === 'move') {
    const updatedStart = Math.max(hourStart, Math.min(hourEnd - drag.item.duration, drag.originStart + deltaHour));
    updateSourceItem(drag.item, { start: updatedStart });
  } else {
    const updatedDuration = Math.max(0.3, Math.min(4, drag.originDur + deltaHour));
    updateSourceItem(drag.item, { duration: updatedDuration });
  }
  drawSchedule();
});

canvas.addEventListener('mouseup', () => { drag = null; });
canvas.addEventListener('mouseleave', () => { drag = null; });
canvas.addEventListener('click', (e) => {
  if (suppressClick) {
    suppressClick = false;
    return;
  }

  const r = canvas.getBoundingClientRect();
  const item = findCanvasItem(e.clientX - r.left, e.clientY - r.top);
  if (!item) return;

  const nextPriority = item.priority === 'top' ? 'default' : 'top';
  const nextColor = nextPriority === 'top' ? '#ffd7df' : '#d8f1e4';
  updateSourceItem(item, { priority: nextPriority, color: nextColor });
  drawSchedule();
  renderHabits();
});

addEventBtn.onclick = () => {
  eventForm.classList.toggle('hidden');
};

eventForm.onsubmit = (e) => {
  e.preventDefault();
  const name = document.getElementById('eventName').value.trim();
  if (!name) return;

  const newEvent = {
    id: ++idSeq,
    label: name,
    start: minutesToHour(document.getElementById('eventStart').value),
    duration: Number(document.getElementById('eventDuration').value) / 60,
    priority: document.getElementById('eventPriority').value,
    color: document.getElementById('eventColor').value,
    notes: document.getElementById('eventNotes').value.trim(),
  };

  oneTimeEventsByDay[selectedDay].push(newEvent);
  eventForm.reset();
  eventForm.classList.add('hidden');
  drawSchedule();
};

toggleHabitForm.onclick = () => habitForm.classList.toggle('hidden');
habitForm.onsubmit = (e) => {
  e.preventDefault();

  const checkedDays = [...habitForm.querySelectorAll('.days-picker input:checked')].map((el) => Number(el.value));
  if (checkedDays.length === 0) return;

  habits.push({
    id: ++idSeq,
    name: document.getElementById('habitName').value.trim(),
    start: minutesToHour(document.getElementById('habitStart').value),
    duration: Number(document.getElementById('habitDuration').value) / 60,
    priority: document.getElementById('habitPriority').value,
    color: document.getElementById('habitColor').value,
    days: checkedDays,
    completedToday: false,
  });

  habitForm.reset();
  habitForm.classList.add('hidden');
  renderHabits();
  drawSchedule();
};

document.getElementById('feedPetBtn').onclick = () => {
  if (points >= 10) {
    points -= 10;
    pointCount.textContent = String(points);
    aiLog.insertAdjacentHTML('afterbegin', '<li>You fed your pet. Nice work staying consistent.</li>');
  }
};

document.getElementById('playPetBtn').onclick = () => {
  aiLog.insertAdjacentHTML('afterbegin', '<li>Play session complete. Motivation boosted.</li>');
};

function addAiLog(text) {
  aiLog.insertAdjacentHTML('afterbegin', `<li>${text}</li>`);
}

aiSendBtn.onclick = () => {
  const text = aiInput.value.trim();
  if (!text) return;

  const lower = text.toLowerCase();
  if (lower.startsWith('add')) {
    const match = text.match(/add\s+(.+)\s+at\s+(\d{1,2}:\d{2})/i);
    const label = match?.[1] || text.replace(/^add\s+/i, '');
    const time = match?.[2] || '15:00';

    oneTimeEventsByDay[selectedDay].push({
      id: ++idSeq,
      label,
      start: minutesToHour(time),
      duration: 1,
      priority: 'default',
      color: '#d8e9ff',
      notes: 'Added by AI',
    });
    addAiLog(`Added "${label}" on ${dayNames[selectedDay]} at ${time}.`);
    drawSchedule();
  } else if (lower.startsWith('move')) {
    const match = text.match(/move\s+(.+)\s+to\s+(\d{1,2}:\d{2})/i);
    if (match) {
      const labelPart = match[1].toLowerCase();
      const found = (oneTimeEventsByDay[selectedDay] || []).find((evt) => evt.label.toLowerCase().includes(labelPart));
      if (found) {
        found.start = minutesToHour(match[2]);
        addAiLog(`Moved "${found.label}" to ${match[2]}.`);
      } else {
        addAiLog(`Couldn't find an event matching "${match[1]}" today.`);
      }
      drawSchedule();
    }
  } else if (lower.startsWith('delete')) {
    const label = text.replace(/^delete\s+/i, '').toLowerCase();
    const dayEvents = oneTimeEventsByDay[selectedDay] || [];
    const idx = dayEvents.findIndex((evt) => evt.label.toLowerCase().includes(label));
    if (idx >= 0) {
      const [removed] = dayEvents.splice(idx, 1);
      addAiLog(`Deleted "${removed.label}".`);
      drawSchedule();
    } else {
      addAiLog(`No matching event found to delete.`);
    }
  } else {
    addAiLog('I can update your schedule, suggest focus blocks, and rebalance your day.');
  }

  aiInput.value = '';
};

document.querySelectorAll('.tabbar button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.remove('active'));
    document.getElementById(btn.dataset.tab).classList.add('active');

    headerTitle.textContent = btn.textContent;
  });
});

renderDayCards();
renderHabits();
drawSchedule();
