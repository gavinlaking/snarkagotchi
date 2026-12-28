const assert = require('assert'), P = require('./src/pet.js');
const all = eval(require('fs').readFileSync('src/snarks.js','utf8') + ';SNARKS');
const t = Date.now(), s = {fed: t, seen: t, used: []};
P.setApp(s, 'slack', t);
const got = new Set(Array.from({length: 10}, () => P.pickSnark(s, all, 'judgy', t).text));
assert.equal(got.size, 10);
assert.equal(P.pickSnark(s, all, 'judgy', t).app, 'slack');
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
