const APPS = {firefox:'Firefox',chrome:'Chrome',terminal:'Terminal',outlook:'Outlook',slack:'Slack',teams:'Teams',heroku_ci:'Heroku CI',github:'GitHub',clickup:'ClickUp',brave:'Brave',editor:'Editor',claude:'Claude',localhost:'Localhost',tinkering:'Tinkering',general:'Something else'};
const dot = (x, r) => `<circle cx="${x}" cy="58" r="${r}"/>`, line = d => `<path d="${d}" fill="none" stroke="#2b2b33" stroke-width="3" stroke-linecap="round"/>`;
const EYES = {open: dot(46,5)+dot(74,5), shut: line('M39 58h14M67 58h14'),
  wink: dot(46,5) + line('M67 60q7-6 14 0'),
  happy: line('M39 60q7-9 14 0M67 60q7-9 14 0')};
// Eyes with whites, so you can see where they are looking.
const gazing = (dx, dy) => [46, 74].map(x => `<circle cx="${x}" cy="58" r="10" fill="#fff"/><circle cx="${x + dx}" cy="${58 + dy}" r="4.5"/>`).join('');
Object.assign(EYES, {wide: gazing(0,0), side: gazing(4.5,0), left: gazing(-4.5,0), upLeft: gazing(-3.2,-3.2), up: gazing(0,-4.5), upRight: gazing(3.2,-3.2), right: gazing(4.5,0), centre: gazing(0,0)});
const MOUTH = {smile: line('M48 76q12 10 24 0'), frown: line('M48 82q12-10 24 0'), flat: line('M50 79h20'),
  smirk: line('M50 80q12 3 22-7'), o: '<ellipse cx="60" cy="80" rx="7" ry="9"/>'};
const FACES = {smug:['happy','smirk'],bored:['shut','flat'],judgy:['side','flat'],delighted:['happy','smile'],sulky:['shut','frown'],hungry:['wide','o'],
  sleepy:['shut','o'],alarmed:['wide','o'],suspicious:['side','smirk'],proud:['happy','smile'],dramatic:['wide','frown'],needy:['open','frown']};

let saved; try { saved = JSON.parse(localStorage.getItem('pet')); } catch {}
const now = Date.now();
const s = saved || {name: newName(), style: 'blob', fed: now, used: []};
if (!s.asleepAt) s.seen = s.activeAt = now;
const $ = id => document.getElementById(id);
const save = () => { try { localStorage.setItem('pet', JSON.stringify(s)); } catch {} };

const moodNow = () => s.asleepAt ? 'sleepy' : s.line?.mood || 'smug';
let gaze = null; // eyes that a gesture shows in place of the mood's own
function drawPet() {
  const [e, m] = FACES[moodNow()];
  $('pet').innerHTML = STYLES[s.style] + `<g fill="#2b2b33">${EYES[!s.asleepAt && gaze || e]}${MOUTH[m]}</g>`;
}
function draw() {
  const t = Date.now(), asleep = !!s.asleepAt, mood = moodNow();
  $('name').textContent = s.name;
  drawPet();
  for (const b of $('picker').children) b.classList.toggle('on', b.dataset.style === s.style);
  // While asleep, the meters stay where they were.
  const left = (since, mins) => Math.max(0, 1 - ((s.asleepAt || t) - since) / (mins * 60e3));
  $('tummy').value = left(s.fed, 120);
  $('attention').value = left(s.seen, 60);
  $('mood').textContent = asleep ? s.napUntil ? 'Having a nap. Zzz.' : 'Asleep. Zzz.' : 'Feeling ' + mood;
  document.body.classList.toggle('asleep', asleep);
  for (const b of $('rate').children) {
    const on = !!s.line && s.ratings?.[s.line.text] === b.dataset.rating;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  }
  $('wake').hidden = !asleep;
  $('feed').disabled = !canFeed(s, t);
  $('feed').textContent = canFeed(s, t) ? 'Feed' : `Feed (${Math.ceil((s.feedBanUntil - t) / 60e3)} min)`;
  $('blindfold').textContent = s.blindfold ? 'Remove blindfold' : 'Blindfold';
  $('blindfold').classList.toggle('on', !!s.blindfold);
  const n = k => (s.today && s.day === new Date(t).toDateString() && s.today[k]) || 0;
  $('tally').textContent = `Today: ${n('feed')} feeds, ${n('pat')} pats, ${n('sleep')} naps`;
  for (const b of $('apps').children) b.classList.toggle('on', b.dataset.app === currentApp(s, t));
  save();
}
// Only one gesture runs at a time. A new one replaces it, then idle blinking resumes.
// These run even when the desktop has animations off: they are tiny swaps, not
// movement. The bobbing is what stops (see style.css).
let eyeTimer;
function gesture(name, wait) {
  clearTimeout(eyeTimer);
  gaze = null;
  const step = ([next, ...rest]) => {
    gaze = next ? next[0] : null;
    drawPet();
    if (next) eyeTimer = setTimeout(step, next[1], rest); else idle();
  };
  eyeTimer = setTimeout(() => s.asleepAt ? idle() : step(GESTURES[name || idleGesture(moodNow())]), wait);
}
function idle() { gesture(null, nextBlink()); }
let spokeAt = Date.now();
// The line and its emotion are set together, so the face always matches.
// Lines without a gesture just get the usual blinks.
function say(text, mood, eyes) {
  delete s.dueAt; spokeAt = Date.now(); s.line = {text, mood}; $('bubble').textContent = text;
  if (eyes) gesture(eyes, 600); else idle();
  draw();
}
const any = list => list[Math.floor(Math.random() * list.length)];
// Just after a switch, the line is always about the app you moved to.
function speak(aboutApp = false) {
  if (s.asleepAt) return;
  const t = Date.now();
  if (t < s.clingyUntil) return say(any(EXTRA.clingy), 'alarmed');
  const snark = pickSnark(s, SNARKS, moodFor(s, t), t, Math.random, aboutApp ? 0 : undefined);
  say(snark.text, snark.emotion, snark.eyes);
}
function react(mood) { s.flash = {mood, until: Date.now() + 60e3}; }
// Anything you do in the window counts as company and puts off the next nap.
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { s.activeAt = Date.now(); }, true);
// Every button goes through here, so every press is counted.
function press(button, id, action) {
  button.onclick = () => { count(s, id, Date.now()); action(); draw(); };
}

for (const [id, label] of Object.entries(APPS)) {
  const b = document.createElement('button');
  b.textContent = label; b.dataset.app = id;
  press(b, id, () => { s.seen = Date.now(); setApp(s, id, s.seen); speak(true); });
  $('apps').append(b);
}
press($('feed'), 'feed', () => {
  const result = feed(s, Date.now());
  if (result === 'refused') return;
  react('delighted');
  if (result === 'banned') say(any(EXTRA.banned), 'sulky'); else speak();
});
press($('pat'), 'pat', () => {
  const tooMuch = pat(s, Date.now());
  s.seen = Date.now();
  react(tooMuch ? 'alarmed' : 'proud');
  speak();
});
press($('sleep'), 'sleep', () => sleep(s, Date.now()));
const wakeUp = () => { wake(s, Date.now()); say(any(EXTRA.woke), 'sleepy'); };
press($('wake'), 'wake', wakeUp);
press($('rename'), 'rename', () => { s.name = newName(); });
for (const [id, body] of Object.entries(STYLES)) {
  const b = document.createElement('button');
  b.title = id; b.dataset.style = id; b.setAttribute('aria-label', id);
  b.innerHTML = `<svg viewBox="0 0 120 120">${body}</svg>`;
  press(b, 'restyle', () => { s.style = id; });
  $('picker').append(b);
}
// Drawn here because not every Linux desktop has an emoji font.
const RATING_FACES = {
  good: ['Made me laugh', '#ffd34d', '<path d="M6 10q2-3 4 0M14 10q2-3 4 0" fill="none" stroke="#2b2b33" stroke-width="1.8" stroke-linecap="round"/><path d="M6.5 13h11q-1 6-5.5 6t-5.5-6Z" fill="#2b2b33"/>'],
  neutral: ['Meh', '#cfd3dd', '<circle cx="8" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/><path d="M8 16h8" stroke="#2b2b33" stroke-width="1.8" stroke-linecap="round"/>'],
  bad: ['Not funny', '#ff9a8b', '<circle cx="8" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/><path d="M8 17.5q4-4 8 0" fill="none" stroke="#2b2b33" stroke-width="1.8" stroke-linecap="round"/>']
};
const showRatings = () => { $('ratings').value = ratedLines(s, SNARKS).join('\n'); };
for (const id of RATINGS) {
  const [label, colour, face] = RATING_FACES[id], b = document.createElement('button');
  b.dataset.rating = id; b.title = label; b.setAttribute('aria-label', label);
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="#2b2b33"><circle cx="12" cy="12" r="11" fill="${colour}"/>${face}</svg>`;
  press(b, 'rate', () => { if (s.line) rate(s, s.line.text, id); showRatings(); });
  $('rate').append(b);
}
press($('copyRatings'), 'copy', () => { $('ratings').select(); document.execCommand('copy'); });
press($('clearRatings'), 'clear', () => { s.ratings = {}; showRatings(); });
showRatings();
press($('blindfold'), 'blindfold', () => {
  s.blindfold = !s.blindfold;
  delete s.detected;
  delete s.dueAt;
  if (s.blindfold) setApp(s, 'general', Date.now());
});
// Only there inside the desktop app. In a plain browser the buttons still work.
const invoke = window.__TAURI__?.core.invoke;
// Shows what really happened, not what was asked for. The choice itself is saved.
async function pin(on) {
  const done = await invoke('set_on_top', {on}).catch(() => false);
  if (!done) return false;
  s.onTop = on;
  $('pin').classList.toggle('on', on);
  $('pin').setAttribute('aria-pressed', on);
  save();
  return true;
}
if (invoke) {
  $('pin').hidden = false;
  press($('pin'), 'pin', async () => {
    if (!await pin(!$('pin').classList.contains('on')) && !s.asleepAt) say(any(EXTRA.noPin), 'sulky');
  });
  // The window may not be on screen yet, so try for a few seconds.
  const restore = async tries => { if (s.onTop && !$('pin').classList.contains('on') && !await pin(true) && tries > 1) setTimeout(restore, 1e3, tries - 1); };
  restore(5);
}
async function look() {
  if (!invoke || s.blindfold || s.asleepAt) return;
  const seen = await invoke('focused_app').catch(() => null);
  if (s.blindfold || s.asleepAt) return;
  observe(s, seen, Date.now());
  if (settled(s, Date.now())) speak(true); else draw();
  if (!$('record').checked) return;
  const line = await invoke('debug_window', {titles: $('titles').checked}).catch(() => null);
  if (line && !seenLines.has(line)) { seenLines.add(line); showLog(); }
}
const showSettle = () => { const {min, max} = settleRange(s); $('settleMin').value = min / 1e3; $('settleMax').value = max / 1e3; };
for (const id of ['settleMin', 'settleMax']) $(id).onchange = () => { setSettle(s, $('settleMin').value, $('settleMax').value); showSettle(); save(); };
showSettle();
// Kept in memory only: closing the app forgets it.
const seenLines = new Set();
const showLog = () => { $('log').value = [...seenLines].join('\n'); };
press($('copy'), 'copy', () => { $('log').select(); document.execCommand('copy'); });
press($('clear'), 'clear', () => { seenLines.clear(); showLog(); });
if (!invoke) $('log').placeholder = 'Only works in the desktop app.';
setInterval(look, 2e3);
speak();
setInterval(() => {
  if (napOver(s, Date.now())) return wakeUp();
  // Not while recording, because sleep stops the window list.
  if (napDue(s, Date.now()) && !$('record').checked) { nap(s, Date.now()); return draw(); }
  if (!s.asleepAt && Date.now() - spokeAt >= snarkEvery(s, Date.now())) speak(); else draw();
}, 5e3);
draw();
