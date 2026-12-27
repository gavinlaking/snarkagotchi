const APPS = {firefox:'Firefox',chrome:'Chrome',terminal:'Terminal',outlook:'Outlook',slack:'Slack',teams:'Teams',heroku_ci:'Heroku CI',github:'GitHub',clickup:'ClickUp',general:'Something else'};
const STYLES = {
  blob: '<path d="M20 100Q5 30 60 25T100 100Z" fill="#8fd3b6"/>',
  cat: '<path d="M25 50L28 12L50 32H70L92 12L95 50Q112 105 60 105T25 50Z" fill="#f4b266"/>',
  ghost: '<path d="M25 105V55Q25 18 60 18T95 55V105L83 94L71 105L60 94L48 105L37 94Z" fill="#c9c3f2"/>'
};
const dot = (x, r) => `<circle cx="${x}" cy="58" r="${r}"/>`, line = d => `<path d="${d}" fill="none" stroke="#2b2b33" stroke-width="3" stroke-linecap="round"/>`;
const EYES = {open: dot(46,5)+dot(74,5), wide: dot(46,8)+dot(74,8), shut: line('M39 58h14M67 58h14'),
  happy: line('M39 60q7-9 14 0M67 60q7-9 14 0'), side: dot(50,4)+dot(78,4)+line('M39 50h14M67 50h14')};
const MOUTH = {smile: line('M48 76q12 10 24 0'), frown: line('M48 82q12-10 24 0'), flat: line('M50 79h20'),
  smirk: line('M50 80q12 3 22-7'), o: '<ellipse cx="60" cy="80" rx="7" ry="9"/>'};
const FACES = {smug:['happy','smirk'],bored:['shut','flat'],judgy:['side','flat'],delighted:['happy','smile'],sulky:['shut','frown'],hungry:['wide','o'],
  sleepy:['shut','o'],alarmed:['wide','o'],suspicious:['side','smirk'],proud:['happy','smile'],dramatic:['wide','frown'],needy:['open','frown']};

let saved; try { saved = JSON.parse(localStorage.getItem('pet')); } catch {}
const now = Date.now();
const s = saved || {name: newName(), style: 'blob', fed: now, used: []};
s.seen = now;
const $ = id => document.getElementById(id);
const save = () => { try { localStorage.setItem('pet', JSON.stringify(s)); } catch {} };

function draw() {
  const t = Date.now(), mood = moodFor(s, t), [e, m] = FACES[mood];
  $('name').textContent = s.name;
  $('pet').innerHTML = STYLES[s.style] + `<g fill="#2b2b33">${EYES[e]}${MOUTH[m]}</g>`;
  $('mood').textContent = 'Feeling ' + mood;
  for (const b of $('apps').children) b.classList.toggle('on', b.dataset.app === currentApp(s, t));
  save();
}
function speak() {
  const t = Date.now();
  $('bubble').textContent = pickSnark(s, SNARKS, moodFor(s, t), t).text;
  draw();
}
function touch(mood) { s.seen = Date.now(); s.flash = {mood, until: s.seen + 60e3}; speak(); }

for (const [id, label] of Object.entries(APPS)) {
  const b = document.createElement('button');
  b.textContent = label; b.dataset.app = id;
  b.onclick = () => { s.seen = Date.now(); setApp(s, id, s.seen); speak(); };
  $('apps').append(b);
}
$('feed').onclick = () => { s.fed = Date.now(); touch('delighted'); };
$('pat').onclick = () => touch('proud');
$('rename').onclick = () => { s.name = newName(); draw(); };
$('restyle').onclick = () => { const k = Object.keys(STYLES); s.style = k[(k.indexOf(s.style) + 1) % k.length]; draw(); };
setInterval(speak, 2 * 60e3);
setInterval(draw, 15e3);
draw();
