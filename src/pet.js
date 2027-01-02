// Pure logic: no DOM, so it is easy to test.
const APP_HOLD = 20 * 60e3;
const SETTLE_MIN = 10e3, SETTLE_MAX = 60e3;
const PAT_LIMIT = 5, PAT_WINDOW = 10 * 60e3, CLINGY_FOR = 10 * 60e3;
const IDLE_LIMIT = 10 * 60e3, NAP_FOR = 5 * 60e3;
const FEED_LIMIT = 3, FEED_WINDOW = 30 * 60e3, FEED_BAN = 30 * 60e3;
function newName(r = Math.random) {
  const a = ['Bis','Mor','Pob','Nib','Wob','Fen','Gub','Tat','Mip','Sco'], b = ['cuit','ris','bin','bles','ble','wick','bins','ty','kin','ne'];
  const t = ['', '', ' the Unimpressed', ' the Peckish', ' of Stockport', ' Esq.'];
  const pick = x => x[Math.floor(r() * x.length)];
  return pick(a) + pick(b) + pick(t);
}
function moodFor(s, now) {
  const mins = t => (now - t) / 60e3, h = new Date(now).getHours();
  if (s.flash && now < s.flash.until) return s.flash.mood;
  if (mins(s.fed) > 120) return 'hungry';
  if (mins(s.seen) > 60) return 'dramatic';
  if (mins(s.seen) > 30) return 'sulky';
  if (mins(s.seen) > 20) return 'needy';
  if (h >= 22 || h < 7) return 'sleepy';
  return null; // nothing pressing: the snark chooses the emotion
}
// The one seam for context: buttons call this now, real detection can later.
function setApp(s, app, now) { s.app = app; s.appAt = now; }
const settleRange = s => s.settle || {min: SETTLE_MIN, max: SETTLE_MAX};
// Takes seconds as typed. Keeps them sensible: 1 to 600, shortest first.
function setSettle(s, min, max) {
  const now = settleRange(s);
  const clean = (v, old) => Number(v) > 0 ? Math.min(600, Math.max(1, Number(v))) * 1e3 : old;
  const a = clean(min, now.min), b = clean(max, now.max);
  s.settle = {min: Math.min(a, b), max: Math.max(a, b)};
}
// Feeds in what detection saw. A button press wins until the focused app changes.
function observe(s, seen, now, r = Math.random) {
  if (!seen) return;
  if (seen !== s.detected) {
    s.detected = seen;
    setApp(s, seen, now);
    // A new switch restarts the wait, so flicking between apps stays quiet.
    const {min, max} = settleRange(s);
    s.dueAt = now + min + r() * (max - min);
  } else if (s.app === seen) s.appAt = now;
}
// True once, when you have stayed put long enough after a switch.
function settled(s, now) {
  if (!s.dueAt || now < s.dueAt) return false;
  delete s.dueAt;
  return true;
}
function currentApp(s, now) { return s.app && now - s.appAt < APP_HOLD ? s.app : 'general'; }
// Banter that is not about any app. It turns up at random between the app lines.
const OFFICE_CHANCE = 1 / 2;
// Some lines only make sense at certain hours, such as the lunch ones.
const inHours = (x, now) => { const h = new Date(now).getHours(); return !x.hours || (h >= x.hours[0] && h < x.hours[1]); };
const AMBIENT = ['smug', 'bored', 'judgy', 'suspicious', 'alarmed', 'proud', 'delighted'];
// Four dimensions: the app, the emotion, what has already been said, and what the
// eyes do about it (the optional `eyes` on a line, a key of GESTURES).
// With a need (hungry, sulky...) the line must match it. Otherwise any ambient
// line for the app will do, and the face follows the line. Pass office = 0 to
// stick to the app. If the app is unknown (or Window Calls is missing), the
// general lines and the banter share one big pile.
function pickSnark(s, all, need, now, r = Math.random, office = OFFICE_CHANCE) {
  const app = currentApp(s, now), banter = r() < office;
  const from = app === 'general' ? ['general', 'office'] : banter ? ['office'] : need ? [app, 'general'] : [app];
  const pool = all.filter(x => from.includes(x.app) && inHours(x, now) && (need ? x.emotion === need : AMBIENT.includes(x.emotion)));
  let fresh = pool.filter(x => !s.used.includes(x.text));
  if (!fresh.length) {
    s.used = s.used.filter(t => !pool.some(x => x.text === t));
    fresh = pool.filter(x => x.text !== s.line?.text);
  }
  const snark = fresh[Math.floor(r() * fresh.length)];
  s.used.push(snark.text);
  return snark;
}
// What the eyes do: each step is [eyes to show, milliseconds].
const GESTURES = {
  blink: [['shut', 140]],
  long: [['shut', 1000]],
  wink: [['wink', 450]],
  side: [['left', 800], ['right', 1000]],
  roll: [['left', 160], ['upLeft', 160], ['up', 260], ['upRight', 160], ['right', 160], ['centre', 200]]
};
const WINKERS = ['smug', 'delighted', 'proud'];
// Between snarks: mostly blinks. Never a roll, because a line has to earn that.
function idleGesture(mood, r = Math.random) {
  const n = r();
  if (n < 0.08) return 'side';
  if (n < 0.18) return 'long';
  if (n < 0.25 && WINKERS.includes(mood)) return 'wink';
  return 'blink';
}
const nextBlink = (r = Math.random) => 3e3 + r() * 17e3; // 3 to 20 seconds
// Counts every press, all time and for today.
function count(s, button, now) {
  const day = new Date(now).toDateString();
  if (s.day !== day) { s.day = day; s.today = {}; }
  s.total = s.total || {};
  s.today[button] = (s.today[button] || 0) + 1;
  s.total[button] = (s.total[button] || 0) + 1;
}
const within = (list, now, span) => [...(list || []), now].filter(t => now - t < span);
// Returns true when this pat tips over into too much.
function pat(s, now) {
  s.pats = within(s.pats, now, PAT_WINDOW);
  if (s.pats.length < PAT_LIMIT) return false;
  s.clingyUntil = now + CLINGY_FOR;
  return true;
}
const canFeed = (s, now) => !(now < s.feedBanUntil);
// Returns 'refused', 'banned' (this meal started a ban) or 'fed'.
function feed(s, now) {
  if (!canFeed(s, now)) return 'refused';
  s.fed = now;
  s.feeds = within(s.feeds, now, FEED_WINDOW);
  if (s.feeds.length < FEED_LIMIT) return 'fed';
  s.feedBanUntil = now + FEED_BAN;
  s.feeds = [];
  return 'banned';
}
const RATINGS = ['good', 'neutral', 'bad'];
// One rating per line. The same rating again takes it back.
function rate(s, text, rating) {
  s.ratings = s.ratings || {};
  if (s.ratings[text] === rating) delete s.ratings[text]; else s.ratings[text] = rating;
}
// Best first. Built only from our own lines, so no window titles can get in.
function ratedLines(s, all) {
  return Object.entries(s.ratings || {})
    .sort((a, b) => RATINGS.indexOf(a[1]) - RATINGS.indexOf(b[1]))
    .map(([text, rating]) => {
      const x = all.find(x => x.text === text) || {app: 'reaction'};
      return [rating, x.app, x.emotion || '-', x.eyes || '-', text].join(' | ');
    });
}
const snarkEvery = (s, now) => now < s.clingyUntil ? 30e3 : 2 * 60e3;
// Sleep lasts until you wake it. A nap ends by itself.
function sleep(s, now) { s.asleepAt = now; delete s.napUntil; }
// Left alone for a while, it naps, wakes, and naps again if still ignored. The
// meters hold during each nap, so neglect arrives more slowly but still arrives.
function napDue(s, now) { return !s.asleepAt && now - s.activeAt >= IDLE_LIMIT; }
function nap(s, now) { sleep(s, now); s.napUntil = now + NAP_FOR; }
function napOver(s, now) { return !!s.asleepAt && now >= s.napUntil; }
// Time stands still while asleep, so every timer moves on by the length of the nap.
function wake(s, now) {
  if (!s.asleepAt) return;
  const slept = now - s.asleepAt, later = t => t + slept;
  for (const k of ['fed', 'seen', 'appAt', 'clingyUntil', 'feedBanUntil']) if (s[k]) s[k] = later(s[k]);
  for (const k of ['pats', 'feeds']) if (s[k]) s[k] = s[k].map(later);
  delete s.flash;
  delete s.asleepAt;
  delete s.napUntil;
  s.activeAt = now;
}
if (typeof module !== 'undefined') module.exports = { napDue, nap, napOver, RATINGS, rate, ratedLines, GESTURES, idleGesture, nextBlink, setSettle, settleRange, observe, settled, newName, moodFor, setApp, currentApp, pickSnark, count, pat, feed, canFeed, snarkEvery, sleep, wake };
