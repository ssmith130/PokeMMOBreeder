// Pokédex tab: PokeMMO's in-game clock and season, and the wild locations from data/dex.json
// (src/extract-dex.py). No DOM here, so Node can test it (test/dex.test.js).
const Dex = (() => {
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const PERIODS = ['Morning', 'Day', 'Night'];
  const FLAG_NAMES = ['', 'Horde of 3', 'Horde of 5', 'Sweet Scent', 'Lure', 'Special', 'Honey Tree'];
  // The in-game clock runs 4x real time on UTC: a game day is 6 real hours and starts again at
  // 00:00, 06:00, 12:00 and 18:00 UTC. Morning 4:00-10:59, Day 11:00-20:59, Night 21:00-3:59 (game time).
  const SPEED = 4, GAME_DAY_MS = 6 * 3600e3, MS_PER_GAME_MIN = 60e3 / SPEED;
  const STARTS = [[4 * 60, 0], [11 * 60, 1], [21 * 60, 2]];   // [game minute, period]
  const periodAt = (min) => (min >= 21 * 60 || min < 4 * 60 ? 2 : min >= 11 * 60 ? 1 : 0);
  function clock(date = new Date()) {
    const t = date.getTime();
    const into = ((t % GAME_DAY_MS) + GAME_DAY_MS) % GAME_DAY_MS;
    const gameMin = Math.floor(into / MS_PER_GAME_MIN);
    const period = periodAt(gameMin);
    // when each of the next three periods starts, in real time
    const dayStart = t - into, next = [];
    for (let d = 0; d < 2 && next.length < 3; d++) {
      for (const [m, p] of STARTS) {
        const at = dayStart + d * GAME_DAY_MS + m * MS_PER_GAME_MIN;
        if (at > t && next.length < 3) next.push({ period: p, name: PERIODS[p], at: new Date(at) });
      }
    }
    return { hour: Math.floor(gameMin / 60), minute: gameMin % 60, period, name: PERIODS[period], next };
  }
  // The next game midnight (00:00, 06:00, 12:00 or 18:00 UTC): when areas that change every game day roll over.
  function nextGameDay(date = new Date()) {
    const t = date.getTime();
    return new Date(t - (((t % GAME_DAY_MS) + GAME_DAY_MS) % GAME_DAY_MS) + GAME_DAY_MS);
  }
  // Areas whose Pokémon the server picks again every game day, so the data can't list them.
  // Altering Cave (PokeMMO wiki): a random gem type each game day, with 3 single encounters of any type,
  // 2 common and 2 rare of that type, a horde of 3 of that type and a horde of 3 of any type.
  const ROTATING = { 'Altering Cave': 'It gets a random gem type, with Pokémon to match: 3 single encounters of any type, 2 common and 2 rare of the gem type, a horde of 3 of the gem type and a horde of 3 of any type. The server picks them at random, so only Unown (always there) is listed.' };
  // Seasons follow the real month (as in Black/White): Spring Jan/May/Sep, Summer Feb/Jun/Oct,
  // Autumn Mar/Jul/Nov, Winter Apr/Aug/Dec. Taken as changing at midnight UTC on the 1st (unconfirmed).
  function season(date = new Date()) {
    const y = date.getUTCFullYear(), mo = date.getUTCMonth();
    return { index: mo % 4, name: SEASONS[mo % 4], next: SEASONS[(mo + 1) % 4], changes: new Date(Date.UTC(y, mo + 1, 1)) };
  }
  // A chance cell: null = "--", a number or [low, high] in %, or a word ("Lure", "Special", "???").
  const cellHigh = (c) => (c == null || typeof c === 'string' ? 0 : Array.isArray(c) ? c[1] : c);
  const cellLow = (c) => (c == null || typeof c === 'string' ? 0 : Array.isArray(c) ? c[0] : c);
  function cellText(c) {
    if (c == null) return '--';
    if (typeof c === 'string') return c;
    const [lo, hi] = Array.isArray(c) ? c : [c, c];
    return lo === hi ? `${hi}%` : `${lo}–${hi}%`;
  }
  // hordes100: horde chances out of the hordes only (they add up to 100%), not out of every encounter
  // (the game's way, where a spot's hordes add up to 5%). Rows other than hordes don't change.
  function row(data, r, hordes100) {
    const [kind, flag, place, min, max, seasons, split] = r;
    const [region, area, partNames] = data.places[place];
    const h = hordes100 && r.length > 10;
    const cells = h ? r.slice(10, 13) : r.slice(7, 10);
    // floor by floor (1F, B1F...) for areas made of parts
    const floors = split ? split.map((f) => ({ part: partNames[f[0]], min: f[1], max: f[2], cells: h ? f.slice(6, 9) : f.slice(3, 6) })) : null;
    return { kind: data.kinds[kind], flag, flagName: FLAG_NAMES[flag] || '', region: data.regions[region], area, place, min, max, seasons, cells, floors };
  }
  // The game's Wild Locations rows of one Pokémon (dex number) in one season (0-3).
  function locations(data, num, seasonIndex, hordes100 = false) {
    return (data.mons[num] || []).filter((r) => r[5] & (1 << seasonIndex)).map((r) => row(data, r, hordes100));
  }
  // Every Pokémon of one area (index into data.places) in one season, by kind of encounter (in the data's
  // order of kinds), then hordes after the single encounters, then the best chance at the given time of day.
  let byPlace = null;
  function atPlace(data, place, seasonIndex, period = 1, hordes100 = false) {
    if (!byPlace || byPlace.data !== data) {
      byPlace = { data, map: new Map() };
      for (const num of Object.keys(data.mons)) for (const r of data.mons[num]) {
        if (!byPlace.map.has(r[2])) byPlace.map.set(r[2], []);
        byPlace.map.get(r[2]).push([+num, r]);
      }
    }
    const out = (byPlace.map.get(place) || []).filter(([, r]) => r[5] & (1 << seasonIndex)).map(([num, r]) => ({ num, ...row(data, r, hordes100) }));
    const rank = (c) => (typeof c === 'string' ? -1 : cellHigh(c));
    return out.sort((a, b) => data.kinds.indexOf(a.kind) - data.kinds.indexOf(b.kind) || a.flag - b.flag
      || rank(b.cells[period]) - rank(a.cells[period]) || Math.max(...b.cells.map(rank)) - Math.max(...a.cells.map(rank)) || a.num - b.num);
  }
  // Areas that have encounters, with the kinds of encounter in each: [{ place, region, area, kinds }].
  function places(data) {
    const kinds = new Map();
    for (const num of Object.keys(data.mons)) for (const r of data.mons[num]) {
      if (!kinds.has(r[2])) kinds.set(r[2], new Set());
      kinds.get(r[2]).add(data.kinds[r[0]]);
    }
    return data.places.map(([region, area], place) => ({ place, region: data.regions[region], area, kinds: [...(kinds.get(place) || [])] }))
      .filter((p) => p.kinds.length);
  }
  const isWild = (data, num) => !!(data.mons[num] && data.mons[num].length);
  // Every Pokémon you can meet in a season at a time of day. hordes: only hordes of 3 or 5 (how players
  // shiny hunt: five at a time with Sweet Scent). Gives each Pokémon its places, best chance first.
  // Encounter kinds for the method filter: every rod counts as fishing, as "Fishing" is the game's own word
  // for a few spots that don't say which rod.
  const RODS = ['Old Rod', 'Good Rod', 'Super Rod', 'Fishing'];
  const kindIs = (kind, want) => !want || kind === want || (want === 'Fishing' && RODS.includes(kind));
  // EVs a Pokémon gives when beaten (HP, Atk, Def, SpA, SpD, Spe) and what it can hold in the wild.
  const evs = (data, num) => { const i = data.info && data.info[num]; return i ? [...i[0]].map(Number) : [0, 0, 0, 0, 0, 0]; };
  const items = (data, num) => { const i = data.info && data.info[num]; return (i && i[1]) || []; };
  // Shiny Wars 2026 tier (0 best, 7 lowest) and its points, or null for a Pokémon the chart leaves out
  const tier = (data, num) => { const t = data.tiers && data.tiers[num]; return t == null ? null : t; };
  const tierPoints = (data, t) => (t == null || !data.tierInfo ? null : data.tierInfo.points[t]);
  // size: 3 or 5 keeps only hordes of that size; kind: an encounter kind (see kindIs)
  function available(data, seasonIndex, period, { hordes = false, region = '', hordes100 = false, kind = '', size = 0 } = {}) {
    const out = [];
    for (const num of Object.keys(data.mons)) {
      const rows = locations(data, num, seasonIndex, hordes100).filter((r) => {
        if (hordes && r.flag !== 1 && r.flag !== 2) return false;
        if (size && r.flag !== (size === 5 ? 2 : 1)) return false;
        if (!kindIs(r.kind, kind)) return false;
        if (region && r.region !== region) return false;
        const c = r.cells[period];
        return typeof c === 'string' ? c === 'Lure' || c === 'Special' ? false : true : cellHigh(c) > 0;
      });
      if (!rows.length) continue;
      rows.sort((a, b) => (b.flag === 2) - (a.flag === 2) || cellHigh(b.cells[period]) - cellHigh(a.cells[period]) || cellLow(b.cells[period]) - cellLow(a.cells[period]));
      out.push({ num: +num, rows });
    }
    return out.sort((a, b) => a.num - b.num);
  }
  return { SEASONS, PERIODS, FLAG_NAMES, SPEED, ROTATING, RODS, tier, tierPoints, clock, nextGameDay, season, locations, atPlace, places, available, isWild, kindIs, evs, items, cellText, cellHigh };
})();
if (typeof module !== 'undefined') module.exports = Dex;
