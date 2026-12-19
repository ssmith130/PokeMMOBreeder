// node test/dex.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Dex = require('../src/dex.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/dex.json'), 'utf8'));
let n = 0;
const t = (name, f) => { f(); n++; console.log('ok', name); };

t('game clock: 4x real time, day restarts every 6 h UTC', () => {
  let c = Dex.clock(new Date(Date.UTC(2026, 11, 17, 0, 0)));
  assert.deepStrictEqual([c.hour, c.minute, c.name], [0, 0, 'Night']);
  c = Dex.clock(new Date(Date.UTC(2026, 11, 17, 1, 0)));   // 1 real hour = 4 game hours
  assert.deepStrictEqual([c.hour, c.minute, c.name], [4, 0, 'Morning']);
  c = Dex.clock(new Date(Date.UTC(2026, 11, 17, 8, 45)));  // 2h45 into the 06:00 day = 11:00
  assert.deepStrictEqual([c.hour, c.minute, c.name], [11, 0, 'Day']);
  c = Dex.clock(new Date(Date.UTC(2026, 11, 17, 17, 14, 59)));  // 5h14m59s in = 20:59
  assert.deepStrictEqual([c.hour, c.minute, c.name], [20, 59, 'Day']);
  assert.strictEqual(c.next[0].name, 'Night');
  assert.strictEqual(c.next[0].at.toISOString(), '2026-12-17T17:15:00.000Z');
  assert.strictEqual(c.next[1].at.toISOString(), '2026-12-17T19:00:00.000Z');   // next Morning, game 4:00
});
t('morning and night last 1h45, day 2h30 real', () => {
  const c = Dex.clock(new Date(Date.UTC(2026, 0, 1, 0, 30)));
  const [m, d, nt] = c.next;
  assert.deepStrictEqual([m.name, d.name, nt.name], ['Morning', 'Day', 'Night']);
  assert.strictEqual((d.at - m.at) / 60e3, 105);
  assert.strictEqual((nt.at - d.at) / 60e3, 150);
});
t('season by month', () => {
  assert.strictEqual(Dex.season(new Date(Date.UTC(2026, 11, 17))).name, 'Winter');
  assert.strictEqual(Dex.season(new Date(Date.UTC(2027, 0, 1))).name, 'Spring');
  assert.strictEqual(Dex.season(new Date(Date.UTC(2026, 5, 3))).name, 'Summer');
  assert.strictEqual(Dex.season(new Date(Date.UTC(2026, 11, 17))).changes.toISOString(), '2027-01-01T00:00:00.000Z');
});
t("Clefairy in winter matches the game's Wild Locations page", () => {
  const rows = Dex.locations(data, 35, 3).map((r) => [r.kind, r.region, r.area, r.min + '-' + r.max, ...r.cells.map(Dex.cellText)].join(' | '));
  assert.deepStrictEqual(rows.slice(0, 9), [
    'Cave | Kanto | Mt. Moon | 9-13 | -- | -- | 5–10%',
    'Cave | Kanto | Mt. Moon | 8-9 | -- | -- | 0–1%',
    'Grass | Kanto | Route 3 | 7-9 | -- | -- | 5%',
    'Grass | Kanto | Route 4 | 12-13 | -- | -- | 5%',
    'Cave | Johto | Safari Zone | 29-32 | -- | -- | 0–20%',
    'Cave | Sinnoh | Mt. Coronet | 14-41 | -- | -- | 0–10%',
    'Grass | Sinnoh | Mt. Coronet | 38-40 | -- | -- | 0–10%',
    'Grass | Unova | Giant Chasm | 53-56 | -- | -- | 0–10%',
    'Cave | Unova | Giant Chasm | 54-56 | -- | -- | 0–10%',
  ]);
  assert.strictEqual(Dex.locations(data, 35, 3)[1].flag, 1);   // the horde row
});
t('hordes out of 100%: a spot\'s hordes add up to 5%, so 1% is one horde in five', () => {
  const r = Dex.locations(data, 35, 3, true)[1];
  assert.strictEqual(Dex.cellText(r.cells[2]), '0–20%');
  assert.strictEqual(Dex.cellText(Dex.locations(data, 35, 3, true)[0].cells[2]), '5–10%');   // not a horde: unchanged
});
t('by place: Mt. Moon in winter has Clefairy, Zubat and Paras', () => {
  const p = Dex.places(data).find((x) => x.area === 'Mt. Moon' && x.region === 'Kanto');
  assert.ok(p && p.kinds.includes('Cave'));
  const nums = new Set(Dex.atPlace(data, p.place, 3, 2).map((r) => r.num));
  for (const n of [35, 41, 46]) assert.ok(nums.has(n), n);
  const all = Dex.places(data);
  assert.ok(all.length > 200 && all.some((x) => x.area === 'Route 1') && all.some((x) => x.kinds.includes('Super Rod')));
});
t('hordes at night in winter include Clefairy, not in the day', () => {
  assert.ok(Dex.available(data, 3, 2, { hordes: true }).some((x) => x.num === 35));
  assert.ok(!Dex.available(data, 3, 1, { hordes: true }).some((x) => x.num === 35));
  assert.ok(Dex.available(data, 3, 2, { hordes: true, region: 'Kanto' }).every((x) => x.rows.every((r) => r.region === 'Kanto' && (r.flag === 1 || r.flag === 2))));
});
t('not wild: Mew', () => assert.ok(!Dex.isWild(data, 151)));
t('floors: Mt. Moon cave row splits into 1F 10%, B1F 5%, B2F 10% with their own levels', () => {
  const r = Dex.locations(data, 35, 3)[0];
  assert.deepStrictEqual(r.floors.map((f) => [f.part, f.min + '-' + f.max, Dex.cellText(f.cells[2])]), [['1F', '9-11', '10%'], ['B1F', '10-12', '5%'], ['B2F', '11-13', '10%']]);
  assert.strictEqual(Dex.locations(data, 35, 3)[2].floors, null);   // Route 3 has no parts
});
t('rooms the data names alike still get their own rows (Seafloor Cavern, Relic Castle B3F)', () => {
  const sc = data.places.find((p) => p[1] === 'Seafloor Cavern');
  assert.ok(sc[2] && sc[2].length > 1 && sc[2][0] === 'Room 1');
  const rc = data.places.find((p) => p[1] === 'Relic Castle');
  assert.ok(rc[2].includes('B3F #1') && rc[2].includes('B3F #2'));
  assert.ok(rc[2].indexOf('Depths #2') < rc[2].indexOf('Depths #10'));
  assert.strictEqual(data.places.filter((p) => p[2]).length, 78);
});
t('Altering Cave rolls over at the next game midnight', () => {
  assert.strictEqual(Dex.nextGameDay(new Date(Date.UTC(2026, 11, 17, 23, 53))).toISOString(), '2026-12-18T00:00:00.000Z');
  assert.strictEqual(Dex.nextGameDay(new Date(Date.UTC(2026, 11, 17, 6, 0))).toISOString(), '2026-12-17T12:00:00.000Z');
  assert.ok(Dex.ROTATING['Altering Cave'] && data.places.some((p) => p[1] === 'Altering Cave'));
});
t('filters: method, horde size, EVs and held items', () => {
  const five = Dex.available(data, 3, 2, { hordes: true, size: 5 });
  assert.ok(five.length && five.every((x) => x.rows.every((r) => r.flag === 2)));
  const rods = Dex.available(data, 3, 1, { kind: 'Fishing' });
  assert.ok(rods.some((x) => x.num === 129) && rods.every((x) => x.rows.every((r) => Dex.RODS.includes(r.kind))));
  assert.ok(Dex.available(data, 3, 1, { kind: 'Headbutt' }).every((x) => x.rows.every((r) => r.kind === 'Headbutt')));
  assert.deepStrictEqual(Dex.evs(data, 16), [0, 0, 0, 0, 0, 1]);     // Pidgey: 1 Speed
  assert.deepStrictEqual(Dex.evs(data, 151), [0, 0, 0, 0, 0, 0]);    // not wild: no info
  assert.deepStrictEqual(Dex.items(data, 63), ['TwistedSpoon']);      // Abra
  assert.strictEqual(Object.keys(data.info).length, Object.keys(data.mons).length);
});
t('Shiny Wars 2026 tiers: a whole line shares one, a named Pokémon keeps its own', () => {
  assert.strictEqual(Dex.tier(data, 6), 0);        // Charizard, from Charmander
  assert.strictEqual(Dex.tier(data, 172), 5);      // Pichu, from Pikachu
  assert.strictEqual(Dex.tier(data, 237), 0);      // Hitmontop, from Tyrogue
  assert.strictEqual(Dex.tier(data, 291), 2);      // Ninjask, from Nincada
  assert.strictEqual(Dex.tier(data, 292), 0);      // Shedinja is named in tier 0
  assert.strictEqual(Dex.tier(data, 29), 6);       // Nidoran (F)
  assert.strictEqual(Dex.tier(data, 32), 5);       // Nidoran (M)
  assert.strictEqual(Dex.tier(data, 150), null);   // Mewtwo: untiered
  assert.strictEqual(Dex.tierPoints(data, 3), 30);
  assert.strictEqual(require('../data/shiny-wars-2026.json').tiers.flat().length, 282);   // the chart's names
});
console.log(n, 'dex tests passed');
