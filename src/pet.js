// Pure logic: no DOM, so it is easy to test.
const APP_HOLD = 20 * 60e3;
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
  const moods = ['smug','bored','judgy','suspicious','alarmed','proud','delighted'];
  return moods[Math.floor(now / (10 * 60e3)) % moods.length];
}
// The one seam for context: buttons call this now, real detection can later.
function setApp(s, app, now) { s.app = app; s.appAt = now; }
function currentApp(s, now) { return s.app && now - s.appAt < APP_HOLD ? s.app : 'general'; }
function pickSnark(s, all, mood, now, r = Math.random) {
  const app = currentApp(s, now), pool = all.filter(x => x.app === app);
  let fresh = pool.filter(x => !s.used.includes(x.text));
  if (!fresh.length) { s.used = s.used.filter(t => !pool.some(x => x.text === t)); fresh = pool; }
  const match = fresh.filter(x => x.emotion === mood), from = match.length ? match : fresh;
  const snark = from[Math.floor(r() * from.length)];
  s.used.push(snark.text);
  return snark;
}
if (typeof module !== 'undefined') module.exports = { newName, moodFor, setApp, currentApp, pickSnark };
