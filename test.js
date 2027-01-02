const assert = require('assert'), P = require('./src/pet.js');
const all = eval(require('fs').readFileSync('src/snarks.js','utf8') + ';SNARKS');
const t = Date.now(), s = {fed: t, seen: t, used: []};
P.setApp(s, 'slack', t);
const emotions = [...new Set(all.map(x => x.emotion))], apps = [...new Set(all.map(x => x.app))];
for (const app of apps) for (const mood of emotions) {
  const q = {used: []}; P.setApp(q, app, t);
  assert(all.some(x => x.app === app && x.emotion === mood), app + ' ' + mood);
  for (let i = 0; i < 20; i++) assert.equal(P.pickSnark(q, all, mood, t).emotion, mood);
}
assert.equal(P.pickSnark(s, all, null, t, Math.random, 0).app, 'slack');
assert.equal(P.currentApp(s, t + 21 * 60e3), 'general');
assert.equal(P.moodFor({fed: t - 3 * 3600e3, seen: t}, t), 'hungry');
console.log('tests pass');

const n = {fed: t, seen: t, used: []};
assert.deepEqual([1, 2, 3, 4].map(() => P.feed(n, t)), ['fed', 'fed', 'banned', 'refused']);
assert.equal(P.canFeed(n, t + 31 * 60e3), true);
assert.deepEqual([1, 2, 3, 4, 5].map(() => P.pat(n, t)), [false, false, false, false, true]);
assert.equal(P.snarkEvery(n, t), 30e3);
P.sleep(n, t); P.wake(n, t + 3600e3);
assert.equal(n.fed, t + 3600e3);
assert.equal(P.canFeed(n, t + 3600e3), false);
P.count(n, 'pat', t); P.count(n, 'pat', t);
assert.equal(n.total.pat, 2);
console.log('behaviour tests pass');

const o = {used: []};
P.observe(o, 'terminal', t); assert.equal(o.app, 'terminal');
P.setApp(o, 'slack', t); P.observe(o, 'terminal', t); assert.equal(o.app, 'slack');
P.observe(o, 'github', t); assert.equal(o.app, 'github');
P.observe(o, null, t); assert.equal(o.app, 'github');
console.log('detection tests pass');

const w = {used: []};
P.observe(w, 'slack', t, () => 0);
assert.equal(P.settled(w, t + 9e3), false);
P.observe(w, 'github', t + 9e3, () => 0);
assert.equal(P.settled(w, t + 12e3), false);
assert.equal(P.settled(w, t + 19e3), true);
assert.equal(P.settled(w, t + 30e3), false);
P.observe(w, 'github', t + 40e3); assert.equal(w.dueAt, undefined);
console.log('switching tests pass');

const d = {used: []};
P.setSettle(d, '30', '5'); assert.deepEqual(d.settle, {min: 5e3, max: 30e3});
P.setSettle(d, '', '9999'); assert.deepEqual(d.settle, {min: 5e3, max: 600e3});
P.setSettle(d, 2, 2); P.observe(d, 'slack', t); assert.equal(d.dueAt, t + 2e3);
console.log('settings tests pass');

for (const x of all) assert(!x.eyes || P.GESTURES[x.eyes], x.text);
for (const g of ['long', 'wink', 'side', 'roll']) assert(all.some(x => x.eyes === g), g);
const idles = mood => new Set([...Array(100).keys()].map(i => P.idleGesture(mood, () => i / 100)));
assert.deepEqual([...idles('smug')].sort(), ['blink', 'long', 'side', 'wink']);
assert(!idles('sulky').has('wink'));
assert.equal(P.nextBlink(() => 0), 3e3);
assert.equal(P.nextBlink(() => 1), 20e3);
console.log('eye tests pass');

const at = h => new Date(2026, 0, 5, h).getTime();
const banter = (h, need = null) => Array.from({length: 300}, () => P.pickSnark({used: [], app: 'slack', appAt: at(h)}, all, need, at(h), Math.random, 1));
assert(banter(12).every(x => x.app === 'office'));
assert(banter(12).some(x => /lunch/i.test(x.text) && x.hours));
for (let h = 0; h < 24; h++) for (const need of [null, ...emotions]) assert(banter(h, need).every(x => !x.hours || (h >= x.hours[0] && h < x.hours[1])));
const mix = Array.from({length: 3000}, () => P.pickSnark({used: [], app: 'slack', appAt: t}, all, null, t).app);
const share = mix.filter(a => a === 'office').length / mix.length;
assert(share > 0.44 && share < 0.56, share);
assert(mix.every(a => a === 'office' || a === 'slack'));
console.log('office tests pass');

// Without Window Calls there is no app, but there is still plenty to say.
const alone = {used: []}, said = new Set();
for (let i = 0; i < 100; i++) said.add(P.pickSnark(alone, all, null, at(10)).text);
assert.equal(said.size, 100);
console.log('no-detection tests pass');

const rated = {}, [one, two, three] = all;
P.rate(rated, one.text, 'bad'); P.rate(rated, two.text, 'good'); P.rate(rated, three.text, 'neutral'); P.rate(rated, 'Zzz', 'good');
const lines = P.ratedLines(rated, all);
assert.deepEqual(lines.map(l => l.split(' | ')[0]), ['good', 'good', 'neutral', 'bad']);
assert.equal(lines[3], `bad | ${one.app} | ${one.emotion} | ${one.eyes || '-'} | ${one.text}`);
assert.equal(lines[1], 'good | reaction | - | - | Zzz');
P.rate(rated, one.text, 'good'); assert.equal(rated.ratings[one.text], 'good');
P.rate(rated, one.text, 'good'); assert(!(one.text in rated.ratings));
assert.deepEqual(P.ratedLines({}, all), []);
console.log('rating tests pass');

// Ignored from the start: 10 minutes awake, 5 asleep, over and over.
const min = 60e3, z = {fed: t, seen: t, activeAt: t, used: []};
assert(!P.napDue(z, t + 9 * min)); assert(P.napDue(z, t + 10 * min));
P.nap(z, t + 10 * min);
assert(!P.napDue(z, t + 12 * min)); assert(!P.napOver(z, t + 14 * min)); assert(P.napOver(z, t + 15 * min));
P.wake(z, t + 15 * min);
assert.equal(z.fed, t + 5 * min); assert.equal(z.seen, t + 5 * min);
assert(!P.napDue(z, t + 24 * min)); assert(P.napDue(z, t + 25 * min));
P.sleep(z, t + 25 * min); assert(!P.napOver(z, t + 500 * min));
const slow = {fed: t, seen: t, activeAt: t, used: []};
let hungryAt = 0;
for (let m = 0; m < 600 && !hungryAt; m++) {
  const at = t + m * min;
  if (P.napOver(slow, at)) P.wake(slow, at); else if (P.napDue(slow, at)) P.nap(slow, at);
  if (!slow.asleepAt && P.moodFor(slow, at) === 'hungry') hungryAt = m;
}
assert(hungryAt > 175 && hungryAt < 190, hungryAt);
console.log('nap tests pass');
